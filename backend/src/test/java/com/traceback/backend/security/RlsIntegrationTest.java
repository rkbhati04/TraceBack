package com.traceback.backend.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.traceback.backend.model.*;
import com.traceback.backend.repository.UserRepository;
import com.traceback.backend.service.MailService;
import com.traceback.backend.service.UserService;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import java.sql.DriverManager;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Real PostgreSQL and real Spring Security/JPA. Never runs on a hosted database. */
@SpringBootTest(properties = {
    "spring.datasource.url=${TRACEBACK_TEST_DB_URL}", "spring.datasource.username=postgres",
    "spring.datasource.password=", "spring.jpa.hibernate.ddl-auto=create", "spring.mail.host="
})
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@EnabledIfEnvironmentVariable(named = "TRACEBACK_TEST_DB_URL", matches = "jdbc:postgresql://127[.]0[.]0[.]1:55432/.*")
class RlsIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired UserRepository users;
    @Autowired UserService profiles;
    @Autowired PasswordEncoder passwords;
    @Autowired JwtUtil jwt;
    @Autowired RlsContext rls;
    @Autowired PlatformTransactionManager manager;
    @PersistenceContext EntityManager em;
    @MockBean MailService mail;
    private Long alice, bob, admin, aliceItem, bobItem;

    @DynamicPropertySource
    static void resetDisposableDatabase(DynamicPropertyRegistry properties) throws Exception {
        String url = System.getenv("TRACEBACK_TEST_DB_URL");
        if (url == null || !url.startsWith("jdbc:postgresql://127.0.0.1:55432/")) {
            throw new IllegalStateException("RLS tests require the dedicated disposable localhost database");
        }
        // Run before Hibernate creates tables, so re-running the suite cannot leave
        // views, functions, or policies from a previous test execution behind.
        try (var connection = DriverManager.getConnection(url, "postgres", "");
                var statement = connection.createStatement()) {
            statement.execute("drop schema if exists traceback_private cascade");
            statement.execute("drop schema public cascade");
            statement.execute("create schema public authorization postgres");
        }
        properties.add("spring.datasource.url", () -> url);
    }

    @BeforeAll void applyToDisposableDatabase() throws Exception {
        assertEquals("127.0.0.1", java.net.URI.create(System.getenv("TRACEBACK_TEST_DB_URL").substring(5)).getHost());
        jdbc.execute("DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF; IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$");
        Path migration;
        try (var files = Files.list(Path.of("..", "supabase", "migrations"))) {
            migration = files.filter(p -> p.toString().endsWith("_spring_backend_ownership_rls.sql")).findFirst().orElseThrow();
        }
        String sql = Files.readString(migration).replace("\uFEFF", "");
        // SET LOCAL and DDL must share one transaction, just like hosted migrations.
        new TransactionTemplate(manager).execute(status -> { jdbc.execute(sql); return null; });
    }

    @BeforeEach void fixtures() {
        SecurityContextHolder.clearContext();
        jdbc.execute("TRUNCATE public.password_reset_tokens, public.claims, public.items, public.users RESTART IDENTITY CASCADE");
        alice = account("alice", UserRole.ROLE_USER);
        bob = account("bob", UserRole.ROLE_USER);
        admin = account("admin", UserRole.ROLE_ADMIN);
        aliceItem = item(alice, "Alice keys");
        bobItem = item(bob, "Bob book");
        reset(mail);
    }

    @AfterEach void clear() {
        SecurityContextHolder.clearContext();
        assertEquals("postgres", jdbc.queryForObject("select current_user", String.class));
    }

    private Long account(String name, UserRole role) {
        return users.save(User.builder().username(name).email(name + "@example.test")
            .password(passwords.encode("test-password"))
            .phoneNumber("private-phone").role(role).build()).getId();
    }
    private Long item(Long reporter, String title) {
        return jdbc.queryForObject("insert into public.items (title,description,type,category,location,date_occurred,status,created_at,reporter_id) values (?, 'Public listing','FOUND','OTHER','Library',current_date,'ACTIVE',now(),?) returning id", Long.class, title, reporter);
    }
    private String token(String name) {
        UserRole role = name.equals("admin") ? UserRole.ROLE_ADMIN : UserRole.ROLE_USER;
        return "Bearer " + jwt.generateToken(new org.springframework.security.core.userdetails.User(name, "unused", List.of(new SimpleGrantedAuthority(role.name()))));
    }
    private <T> T asUser(String name, Supplier<T> work) {
        if (name == null) SecurityContextHolder.clearContext();
        else SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(name, null, List.of(new SimpleGrantedAuthority("ROLE_USER"))));
        try {
            return new TransactionTemplate(manager).execute(status -> { rls.initialize(); return work.get(); });
        } finally { SecurityContextHolder.clearContext(); }
    }
    private long count(String table) {
        return ((Number) em.createNativeQuery("select count(*) from public." + table).getSingleResult()).longValue();
    }
    private Map<String,Object> itemBody(String title) {
        return Map.of("title",title,"description","Description","type","FOUND","category","OTHER","location","Library","dateOccurred","2026-12-16");
    }

    @Test void databasePoliciesHideOtherProfilesAndRejectPrivilegeEscalation() {
        assertEquals(1L, asUser("alice", () -> count("users")));
        assertEquals(3L, asUser("admin", () -> count("users")));
        assertEquals(0L, asUser(null, () -> count("users")));
        assertThrows(RuntimeException.class, () -> asUser("alice", () -> em.createNativeQuery("update public.users set role='ROLE_ADMIN' where id=" + alice).executeUpdate()));
        assertThrows(RuntimeException.class, () -> asUser("alice", () -> count("password_reset_tokens")));
        assertEquals(0, asUser("alice", () -> em.createNativeQuery("update public.items set title='stolen' where id=" + bobItem).executeUpdate()));
        assertThrows(RuntimeException.class, () -> asUser("alice", () -> em.createNativeQuery("update public.items set reporter_id=" + bob + " where id=" + aliceItem).executeUpdate()));
        assertThrows(RuntimeException.class, () -> asUser("alice", () -> em.createNativeQuery("insert into public.claims (claimer_id,item_id,proof_of_ownership,status,created_at) values (" + bob + "," + aliceItem + ",'forged','PENDING',now())").executeUpdate()));
    }

    @Test void profileEditsUseColumnGrantsWithoutChangingCredentialsOrRole() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("alice", null, List.of(new SimpleGrantedAuthority("ROLE_USER"))));
        try {
            profiles.updateUser(alice, User.builder().email("updated@example.test").phoneNumber("new-phone").build());
        } finally { SecurityContextHolder.clearContext(); }
        assertEquals("updated@example.test", jdbc.queryForObject("select email from public.users where id=?",String.class,alice));
        assertEquals("ROLE_USER", jdbc.queryForObject("select role from public.users where id=?",String.class,alice));
        assertTrue(passwords.matches("test-password",jdbc.queryForObject("select password from public.users where id=?",String.class,alice)));
    }

    @Test void pooledIdentityAndRoleResetAfterCommitAndRollback() {
        assertEquals(alice.toString(), asUser("alice", () -> em.createNativeQuery("select current_setting('traceback.user_id')").getSingleResult()));
        assertEquals(bob.toString(), asUser("bob", () -> em.createNativeQuery("select current_setting('traceback.user_id')").getSingleResult()));
        assertThrows(IllegalStateException.class, () -> asUser("alice", () -> { throw new IllegalStateException("force rollback"); }));
        assertEquals(0L, asUser(null, () -> count("users")));
        assertEquals("postgres", jdbc.queryForObject("select current_user", String.class));
        assertTrue(jdbc.queryForObject("select coalesce(current_setting('traceback.user_id',true),'') = ''", Boolean.class));
    }

    @Test void publicDirectoryStaysPublicAndItemWritesRequireOwnership() throws Exception {
        mvc.perform(get("/items")).andExpect(status().isOk())
            .andExpect(jsonPath("$[0].reporter.username").exists())
            .andExpect(jsonPath("$[0].reporter.email").doesNotExist())
            .andExpect(jsonPath("$[0].reporter.password").doesNotExist());
        mvc.perform(put("/items/"+aliceItem).header("Authorization",token("bob"))
            .contentType("application/json").content(json.writeValueAsString(itemBody("Stolen"))))
            .andExpect(status().isForbidden());
        mvc.perform(delete("/items/"+aliceItem).header("Authorization",token("bob"))).andExpect(status().isForbidden());
        mvc.perform(put("/items/"+aliceItem).header("Authorization",token("alice"))
            .contentType("application/json").content(json.writeValueAsString(itemBody("Updated"))))
            .andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Updated"));
        mvc.perform(post("/items").header("Authorization",token("alice"))
            .contentType("application/json").content(json.writeValueAsString(itemBody("New listing"))))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.reporter.id").value(alice.intValue()));
    }

    @Test void privateClaimsStayWithClaimerWhileAdminsCanApprove() throws Exception {
        String response=mvc.perform(post("/items/"+aliceItem+"/claims").header("Authorization",token("bob"))
            .contentType("application/json").content("{\"proofOfOwnership\":\"Private evidence\"}"))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long claim=json.readTree(response).get("id").asLong();
        mvc.perform(get("/claims/my-claims").header("Authorization",token("alice"))).andExpect(status().isOk()).andExpect(content().json("[]"));
        mvc.perform(get("/claims/my-claims").header("Authorization",token("bob"))).andExpect(status().isOk()).andExpect(jsonPath("$[0].proofOfOwnership").value("Private evidence"));
        assertEquals(0L, asUser("alice", () -> count("claims")));
        assertEquals(1L, asUser("bob", () -> count("claims")));
        mvc.perform(get("/admin/claims").header("Authorization",token("bob"))).andExpect(status().isForbidden());
        mvc.perform(put("/admin/claims/"+claim+"/status").param("status","APPROVED").header("Authorization",token("admin")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("APPROVED"));
        assertEquals("RESOLVED", jdbc.queryForObject("select status from public.items where id=?",String.class,aliceItem));
    }

    @Test void deletingOwnItemCascadesWithoutDisclosingOtherPeoplesClaims() throws Exception {
        jdbc.update("insert into public.claims (claimer_id,item_id,proof_of_ownership,status,created_at) values (?,?,'private','PENDING',now())", bob,aliceItem);
        mvc.perform(delete("/items/"+aliceItem).header("Authorization",token("alice"))).andExpect(status().isNoContent());
        assertEquals(0, jdbc.queryForObject("select count(*) from public.claims",Integer.class));
    }

    @Test void registrationLoginProfileAndPasswordResetKeepWorking() throws Exception {
        mvc.perform(post("/auth/register").contentType("application/json")
            .content("{\"username\":\"carol\",\"email\":\"carol@example.test\",\"password\":\"test-password\"}"))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.role").value("ROLE_USER"));
        mvc.perform(post("/auth/login").contentType("application/json")
            .content("{\"username\":\"alice\",\"password\":\"test-password\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.token").exists());
        mvc.perform(get("/auth/me").header("Authorization",token("alice")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.username").value("alice"));
        mvc.perform(post("/auth/forgot-password").contentType("application/json")
            .content("{\"email\":\"alice@example.test\"}")).andExpect(status().isOk());
        ArgumentCaptor<String> link=ArgumentCaptor.forClass(String.class);
        verify(mail).sendPasswordReset(eq("alice@example.test"),eq("alice"),link.capture(),anyLong());
        String resetToken=link.getValue().split("token=")[1];
        mvc.perform(post("/auth/reset-password").contentType("application/json")
            .content(json.writeValueAsString(Map.of("token",resetToken,"password","new-test-password"))))
            .andExpect(status().isOk());
        mvc.perform(post("/auth/login").contentType("application/json")
            .content("{\"username\":\"alice\",\"password\":\"new-test-password\"}"))
            .andExpect(status().isOk());
    }
}
