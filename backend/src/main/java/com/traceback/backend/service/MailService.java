package com.traceback.backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

/**
 * Sends transactional email when SMTP is configured.
 *
 * With no SMTP host the reset link is written to the server log instead, so
 * the flow can still be exercised in development without an email provider.
 */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String host;
    private final String from;

    public MailService(
            ObjectProvider<JavaMailSender> mailSender,
            @Value("${spring.mail.host:}") String host,
            @Value("${app.mail.from:no-reply@traceback.local}") String from) {
        this.mailSender = mailSender;
        this.host = host;
        this.from = from;
    }

    public void sendPasswordReset(String to, String username, String link, long minutes) {
        if (!StringUtils.hasText(host)) {
            log.warn(
                "Mail is not configured (spring.mail.host is empty). "
                    + "Password reset link for {}: {}",
                to,
                link
            );
            return;
        }

        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null) {
            log.warn(
                "No mail sender bean is available. Password reset link for {}: {}",
                to,
                link
            );
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject("Reset your TraceBack password");
        message.setText(
            """
            Hello %s,

            We received a request to reset the password for your TraceBack account.

            Open this link within %d minutes to choose a new password:
            %s

            If you did not ask for this, you can ignore this email. Your password
            will not change.

            TraceBack
            """.formatted(username, minutes, link)
        );

        try {
            sender.send(message);
        } catch (MailException ex) {
            log.error("Could not send password reset email to {}", to, ex);
        }
    }
}
