package com.traceback.backend.security;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Aspect
@Component
public class RlsTransactionAspect {
    private final TransactionTemplate transactions;
    private final RlsContext context;
    private final ThreadLocal<Boolean> active = new ThreadLocal<>();

    public RlsTransactionAspect(PlatformTransactionManager manager, RlsContext context) {
        this.transactions = new TransactionTemplate(manager);
        this.context = context;
    }

    @Around("@within(com.traceback.backend.security.RlsProtected) || "
            + "@annotation(com.traceback.backend.security.RlsProtected)")
    public Object protect(ProceedingJoinPoint invocation) throws Throwable {
        if (Boolean.TRUE.equals(active.get())) {
            return invocation.proceed(); // nested service calls keep the same identity
        }
        active.set(true);
        try {
            return transactions.execute(status -> {
                context.initialize();
                try {
                    return invocation.proceed();
                } catch (RuntimeException | Error ex) {
                    throw ex;
                } catch (Throwable ex) {
                    throw new CheckedWorkFailure(ex);
                }
            });
        } catch (CheckedWorkFailure ex) {
            throw ex.getCause();
        } finally {
            active.remove();
        }
    }

    private static class CheckedWorkFailure extends RuntimeException {
        CheckedWorkFailure(Throwable cause) { super(cause); }
    }
}
