/*
 * Decompiled with CFR 0.152.
 */
package oracle.fsgbu.app;

import com.ulisesbocchio.jasyptspringboot.annotation.EnableEncryptableProperties;
import oracle.fsgbu.api.SagaAPI;
import oracle.fsgbu.listeners.http.HTTPListener;
import oracle.fsgbu.models.LoggerProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.ComponentScans;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ComponentScans(value={@ComponentScan(basePackageClasses={HTTPListener.class}), @ComponentScan(basePackageClasses={SagaAPI.class}), @ComponentScan(basePackageClasses={LoggerProperties.class}), @ComponentScan})
@EnableScheduling
@EnableAutoConfiguration(exclude={DataSourceAutoConfiguration.class})
@EnableEncryptableProperties
public class OracleBankingSaga {
    public static void main(String[] args) {
        SpringApplication.run(OracleBankingSaga.class, args);
    }
}

