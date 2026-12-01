# SSL and Oracle JMS system properties

These properties are Java system properties used when Saga connects to HTTPS or
Oracle AQ/JMS services protected by TLS or mutual TLS (mTLS).

| Property | Purpose |
| --- | --- |
| `javax.net.ssl.trustStore` | Path to a truststore file containing the CA/server certificates that Java trusts. |
| `javax.net.ssl.trustStorePassword` | Password of the truststore. |
| `javax.net.ssl.keyStore` | Path to a keystore containing the client certificate and its private key. |
| `javax.net.ssl.keyStorePassword` | Password of the keystore. |
| `oracle.jms.traceLevel` | Diagnostic log level for Oracle JMS/AQ. |

## When to configure them

Configure the four SSL properties only when the target HTTPS endpoint or
Oracle AQ/JMS service requires TLS/mTLS and the corresponding `.jks` or `.p12`
files are available. If the local environment uses an ordinary Oracle JDBC
connection such as `jdbc:oracle:thin:@//host:port/service`, or TLS has not been
configured, remove these properties from the YAML.

`oracle.jms.traceLevel` is optional. Add it only while troubleshooting Oracle
JMS/AQ, using a valid string value accepted by the installed Oracle JMS driver.

## Important YAML rule

Do not keep an entry with a missing or `null` `sysPropValue`. The current Saga
application calls Java `System.setProperty`, which rejects a null value and
causes startup to fail with `NullPointerException`.

For a local non-TLS setup, retain only properties that have real values, for
example:

```yaml
system-properties:
  sysPropList:
    - sysPropName: "oracle.jms.minSleepTime"
      sysPropValue: "1000"
    - sysPropName: "oracle.jms.maxSleepTime"
      sysPropValue: "4000"
    - sysPropName: "oracle.jms.orderWithSelector"
      sysPropValue: "false"
    - sysPropName: "oracle.jms.useJmsNotification"
      sysPropValue: "false"
```
