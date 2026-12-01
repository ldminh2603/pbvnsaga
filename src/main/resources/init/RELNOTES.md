# SAGA Release Notes

## [v5.1.4]
15.jul.2024

* Support for Sharded Queues (TEQ):
Sharded queues are high-performance, scalable, database-backed queues in Oracle TEQ architecture. New version of saga has been tested with Sharded Queues and necessary changes have been incorporated.
 
* RepositoryDB Feature:
A new Saga Repository DB schema has been introduced to store Saga's DB objects. This includes tables for saga information, auditing, locks, and retry logs. The schema objects are self-created or upgraded by the saga application at startup if a valid Oracle connection is provided in `repositoryDBAuthCredentialName`. The package `pkg_saga` is also managed by the saga application, no longer needing installation in individual schemas. Two new properties, `repositoryDBAuthCredentialName` and `skipRepositoryDBInstall`, have been added to control this feature.
 
* TargetEndPoint Changes:
Direct transport of messages to multiple target endpoints is now supported. Previously, only one target endpoint was possible, and routing rules using "msgCode" definition, had to be used for multiple targets. Existing application YAMLs must be updated to use the new `targetEndPoints` array format.
 
* SplitPayload Features:
Added the ability to split payloads before sending them to target endpoints. This is useful for payloads with multiple parts, such as JSON arrays. New properties include `payloadSplitMode` (with options "none", "jsonArray", "delimited"), `payloadSplitDelimiter`, and `payloadSplitBatchSize`.
 
* FileReadFormat: 
Enhancement in File/Static-File Endpoint: The file reading feature has been enhanced with a new `fileReadMode` property. Options are "text" (default), "xls_json" (for reading Excel files as JSON), and "base64" (for reading files in base64 encoding).
 
* HTTP Listener Endpoint with Path Variables:
HTTP listener endpoints can now include path variables in the URL definition. For example, a URL like `/saga/http/get/{id}` will pass the variable `{id}` to the target endpoints as headers.
 
* Scheduling a Single Endpoint
Scheduling a Single Endpoint to Trigger at a Pre-defined Frequency: Endpoints can now be scheduled directly using a `cronExpression` in the `additionalProperties` section, eliminating the need for a separate job endpoint. The job endpoint feature is still available for more complex scheduling needs.
 
* HealthCheck Features:
A health check feature has been added to invoke endpoints periodically for connectivity checks. The status of these health checks is logged, and a new `stats.html` page displays the health status. New properties include `healthCheckFrequency` (a cron expression), `healthCheckLoggingRequired` (default true), and `healthCheckRequired` (default false).
 
* Enhanced Application Shutdown Hook:
API endpoints have been enhanced to allow stopping, starting, and restarting listener endpoints individually. For example, you can now temporarily stop a TEQ listener while keeping other listeners running.


## [v5.1.3]
22.may.2024

* Added feature of Health check on endpoints with option of scheduling the frequency of HealthCheck 


## [v5.1.2]
14.mar.2024

* Added main Index page documentation
* EndPoint Statistics & Status : Introduced user-friendly interface for viewing Status of endpoint & statistics like Invocations details, failures, restart & avg resp time 
* Enhanced SAGA-UI:
* In-corporated SAGA Docs & Release, documentation related SAGA can viewed through user-interface.
* The Logs Explorer lets you find and view your logs so that you can troubleshoot problems, this can be used to view SAGA logs as well as the other application or db logs
* Transport Options:
* Added feature of Java EndPoint where we can execute any external class using listeners & endpoints
* We've expanded transport support to include TCP.           
* Added option forwarding headers from existing listeners & endpoints using header filter
* Uptake of Spring Boot 2.7.18: ensuring compatibility with the latest technologies.
* Extended Shutdown Hook support for JOB and HTTP Listener Endpoints
* Enhanced SMTP to support html content
* Static EndPoint feature : Added feature of loading table data or properties on start-up using endpoint        
* Retry Enhancements
* Added option of retryCooldownDuration
* Incorporated retry login on endpoints as well, Exceptions can be configured using option retryOnException


## [v5.1.1]
23.feb.2024

* Added Shutdown Hook Support to remove the background JVM threads upon shutdown of Application

## [v5.0.2]
15.sep.2024

* SAGA-UI: We've introduced SAGA-UI, providing a user-friendly interface for viewing and modifying the application.yaml configuration.
* Uptake of Spring Boot 2.7.14: ensuring compatibility with the latest technologies.
* JASYPT Encryption: Added support for JASYPT encryption, enhancing security by protecting sensitive fields in application properties.
* Sequential HTTP Transport: Leverage sequential HTTP transport for improved data handling.
* Tuples Feature: A new feature allows for runtime variable replacement in payloads and properties, offering greater flexibility.
* Transport Options: We've expanded transport support to include SMPP and SMTP.
* IBM MQ Issue Fix: A critical issue related to IBM MQ processing has been resolved.
* Async Capabilities: SAGA now enables non-blocking invocation of endpoints using asynchronous threads, improving performance.
* Scheduler Support: You can now schedule periodic workloads using crontab expressions declaratively.
* Security Enhancements: We've implemented security fixes in alignment with OSSA OWASP scans.
