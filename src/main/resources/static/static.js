var applicationYaml_static=`---
jasypt:
  encryptor:
    password: g1QFc2W1DA2n3c30530q1C0v0R6dCA
server:
   port: 8081
application:
   name: saga-static
   retryThreadSleep: 1000
   retryCount: 60
   loggerEndpoint: #sagaLoggerEP #
   asycThreadsEnabled: true
   asycThreadPoolSize: 5
   asycThreadPoolMaxSize: 5
   asycThreadQueuelSize: 5

system-properties:
   sysPropList:
   -  name: javax.net.ssl.trustStore
      value:
   -  name: javax.net.ssl.trustStorePassword
      value:
   -  name: javax.net.ssl.keyStore
      value:
   -  name: javax.net.ssl.keyStorePassword
      value:
   -  name: oracle.jms.traceLevel
      value: # set to 6 if you want to trace AQ
   -  name: oracle.jms.minSleepTime
      value: 100
   -  name: oracle.jms.maxSleepTime
      value: 4000
transports:
# logging:
#   config: /tmp/logback.xml
   endPoints:
   -  endPointName: dbProcEP
      transport: oracle
      authCredialName: db_cred
      oracleEndPoint:
         statement: begin :output := fn_process(:input,:headers,:outputheaders); end;
      msgCodeIdentifier:
         identifier: header
         identifierTag: msgCode
   -  endPointName: jmsQueue
      transport: jms
      jmsEndPoint:
         queueName: jms/TestJMSQueue1
   -  endPointName: mqPutEP
      transport: mq
      mqEndPoint:
         queueName: queue:///DEV.QUEUE.1
      authCredialName: ibmmq_cred
   -  endPointName: sagaLoggerEP
      transport: oracle
      authCredialName: db_cred
      oracleEndPoint:
         statement: begin pr_saga_log(:input); end;
      AdditionalProperties:
         runAsync: true
   -  endPointName: fileWrterEP
      transport: file
      fileEndPoint:
         fileName: /Users/RVIJAYAN/Downloads/tmp/a.txt
         wipDirectory: /Users/RVIJAYAN/Downloads/tmp2/
         fileContent: oracle
         #fileContent: payload
         file-write-mode: append
         statement: select :fileName || (sysdate+level) from dual connect by level < 10
      authCredialName: db_cred
   -  endPointName: restAPIEP
      transport: http
      httpEndPoint:
         endPointURL: http://whf00ova.in.oracle.com:32517/ords/RESTUTIL/RestTest/RestTest/
         httpMethod: GET
      headers:
      -  headerName: Content-Type
         headerValue: application/json
   -  endPointName: getSomething
      transport: http
      target-end-point: dbProcEP
      httpEndPoint:
         endPointURL: /get/something
         httpMethod: GET
      headers:
      -  headerName: Content-Type
         headerValue: application/json
   -  endPointName: postSomething
      transport: http
      httpEndPoint:
         endPointURL: /post/something
         httpMethod: POST
      target-end-point: dbProcEP
      logging-required: false
      headers:
      -  headerName: Content-Type
         headerValue: application/json
   -  endPointName: postAPIEP
      transport: http
      httpEndPoint:
         endPointURL: http://whf00ova.in.oracle.com:32517/ords/RESTUTIL/RestTest/RestTest/
         httpMethod: POST
      headers:
      -  headerName: Content-Type
         headerValue: application/json
   -  endPointName: kafkaPutEP
      transport: kafka
      authCredialName: kafka_cred
      kafkaEndPoint:
         topic: saga-notification-topic
         groupId: saga-1
      msgCodeIdentifier:
         identifier: jsonPath
         identifierTag: /msgCode
   -  endPointName: jmsEP
      transport: jms
      jmsEndPoint:
         queueName: jms/q
         queueConnectionFactory: jms/qcf
      authCredialName: jms_cred
   -  endPointName: shellEP
      transport: shell
      payload-identifier:
         value: ls -alrt /tmp
   -  endPointName: aqPutEP
      transport: aq
      aqEndPoint:
         queueName: EVENT_REPLY_Q
      authCredialName: db_cred
   -  endPointName: aqEventListener
      transport: aq
      aqEndPoint:
        queueName: EVENT_NOTIF_Q
      authCredialName: db_cred
      msgCodeIdentifier:
        value: unitTest
      headers:
      - headerName: "Content-Type"
      - headerName: "fileName"
      - headerName: "saga_proxy_queue"
      additionalProperties:
         listenerThreads: 3
   -  endPointName: mqListenerEP
      transport: mq
      mqEndPoint:
         queueName: queue:///DEV.QUEUE.1
      msgCodeIdentifier:
         value: t24Response
      authCredialName: ibmmq_cred
   -  endPointName: jobEP
      transport: job
      payload-identifier:         
         value1: "<job>hi</job>"
      targetEndPoint: fileWatcherEP
      jobEndPoint:
         groupName: jobGroup
         cronExpression: "0/20 * * * * ?"
      authCredialName: db_cred
      additionalProperties:
         runAsync : true
         skipOnConcurrency: true
   -  endPointName: kafkaListner
      transport: kafka
      kafkaEndPoint:
         topic: saga-listen-topic
         groupId: saga-2
      authCredialName: kafka_cred
      msgCodeIdentifier:
         value: messageFromKafka
   -  endPointName: fileWatcherEP
      #transport: file
      transport: scandir
      fileEndPoint:
         fileWatchDirectory: /Users/RVIJAYAN/Downloads/tmp/
         fileArchiveDirectory: /Users/RVIJAYAN/Downloads/tmp1/
         graceTime: 10000
         sleepTime: 1000
      authCredialName: db_cred
      additionalProperties:
         listenerThreads: 3
         runAsync: false
         skipOnConcurrency: true
      #targetEndPoint: fileWrterEP
messages:
   msgCodes:
   -  msgCode: unitTest
      endPointNames:
      -  endPointName: dbProcEP
      -  endPointName: fileWrterEP
      -  endPointName: shellEP
      -  endPointName: restAPIEP
      -  endPointName: postAPIEP
      #-  endPointName: kafkaPutEP
      -  endPointName: mqPutEP
      -  endPointName: aqPutEP
      #-  endPointName: jmsEP
listeners:
   endPointNames:
   - endPointName: getSomething
   - endPointName: jmsEP
   - endPointName: aqEventListener
   - endPointName: mqListenerEP
   - endPointName: kafkaListner
   - endPointName: jobEP
   - endPointName: fileWatcherEP
   - endPointName: fileWrterEP
authorization:
   credentials:
# - endPointName: aqEventListener2
# - endPointName: kafkaListner
#  - endPointName: fileWatcherEP
   -  authCredialName: db_cred
      oracleConnection:
         #oracleJndi: jdbc/aqConn
         dbUrl: jdbc:oracle:thin:@//whf00ova.in.oracle.com:1521/PDB1
         initialPoolSize: 2
         minPoolSize: 2
         maxPoolSize: 20
         userName: RESTUTIL
         password: RESTUTIL
   -  authCredialName: ibmmq_cred
      mqConnection:
         queueManager: QM1
         channel: DEV.ADMIN.SVRCONN
         host: 100.76.135.165
         port: '1414'
         userName: admin
         password: passw0rd
         appName: Oracle-Saga
         #sslCiphreSuite: TLS_RSA_WITH_AES_256_CBC_SHA256
   -  authCredialName: authToken
      httpConnection:
         authType: OAUTH2
         keyUrl: http://fsgbu-mum-266.snbomprshared1.gbucdsint02bom.oraclevcn.com:32515/ords/RESTUTIL/oauth/token
         authMethod: Basic # optional
         userName: XjT79KzA6X-gJGXVYcKI-w..
         password: kiNrAFAVmTLyZkZ_Ie3xZg..
   -  authCredialName: jms_cred
      jmsConnection:
         initialContextFactory: weblogic.jndi.WLInitialContextFactory
         providerURL: t3://10.40.158.90:7001
   -  authCredialName: kafka_cred
      kafkaConnection:
         bootStrapServers: 10.40.158.90:9092
         kafkaProperties: /Users/ranjith/Downloads/saga/OracleSagaApplication/OracleSagaApplication/src/main/resources/kafkaProp.properties`

meta_general_static={"obj":[{"name":"name","class":"java.lang.String","doc":"Hello Motto"},{"name":"retryThreadSleep","class":"int"},{"name":"retryCount","class":"int"},{"name":"loggerEndpoint","class":"int"},{"name":"asycThreadsEnabled","class":"boolean"},{"name":"asycThreadPoolSize","class":"int"},{"name":"asycThreadPoolMaxSize","class":"int"},{"name":"asycThreadQueuelSize","class":"int"},{"name":"apiAuthUser","class":"int"},{"name":"apiAuthPassword","class":"int"},{"name":"sysPropList","class":"java.util.List","obj":[{"name":"name","class":"java.lang.String"},{"name":"value","class":"java.lang.String"}]}]};
meta_listeners_static={"obj":[{"name":"endPointName","class":"java.lang.String"}]};
meta_msgs_static={"obj":[{"name":"msgCode","class":"java.lang.String"},{"name":"endPointNames","class":"java.util.List","obj":[{"name":"endPointName","class":"java.lang.String"}]}]};
meta_transport_static={"obj":[{"name":"endPointName","class":"java.lang.String","doc":"Unique Name for the EndPoint"},{"name":"transport","class":"java.lang.String","lov":["AQ","FILE","HTTP","JMS","JOB","KAFKA","MQ","ORACLE","SCANDIR","SHELL"],"doc":"EndPoint Transport Type"},{"name":"authCredialName","class":"java.lang.String","doc":"Authentication Credential Name for Endpoint Connection. It should be a valid CredentialName defined in the credentials section"},{"name":"targetEndPoint","class":"java.lang.String","doc":"If this value is specified then, after execution of current EndPoint, the output (i.e. Response Payload and Response Headers) will be forwarded as the input to this target Endpoint"},{"name":"aqEndPoint","class":"oracle.fsgbu.models.endpoints.AqEndPoint","doc":"AQ (TEQ) EndPoint. This can be a Listener type or Transport Type. For Listener type Endpoint, a DB Queue will be constantly watched for arrival of new messages. For Transport type EndPoints, the content will be sent to specific TEQ Queue","endPointType":["AQ"],"obj":[{"name":"queueName","class":"java.lang.String","doc":"TEQ Queue Name"}]},{"name":"fileEndPoint","class":"oracle.fsgbu.models.endpoints.FileEndPoint","doc":"File EndPoint. This can be a Listener type or Transport Type. For Listener type EndPoint, an OS directory will be watched constantly or scanned periodically for arrival of new files. For Transport type EndPoint, a file will be written with the content specified in the payload","endPointType":["FILE","SCANDIR"],"obj":[{"name":"fileName","class":"java.lang.String","doc":"File Name"},{"name":"wipDirectory","class":"java.lang.String","doc":"Work-in-Progress Directory. The Files will be copied in this directory. Application should have read-write permission. The value must end with trailing slash"},{"name":"fileContent","class":"java.lang.String","doc":"Content of the file"},{"name":"fileNameTagIdentifier","class":"java.lang.String","doc":"The Name of the file will be derived based on fileNameTagIdentifier and fileNameTag. Value can be JSON Path or Header Name or a Fixed Name","lov":["jsonPath","header","fixed"]},{"name":"fileNameTag","class":"java.lang.String","doc":"The Name of the file will be derived based on this tag. The value of the tag can be entered in this property"},{"name":"fileWriteMode","class":"java.lang.String","lov":["append","replace"],"doc":"Indicate if the file has to be appended or replace. In case of Append mode, the content will be appended to the end of file. If no file is present then the file will be created"},{"name":"fileWatchDirectory","class":"java.lang.String","doc":"File Watch Directory of the File Listener Endpoint. The value must end with trailing slash"},{"name":"fileArchiveDirectory","class":"java.lang.String","doc":"File Archive Directory. The value must end with trailing slash"},{"name":"graceTime","class":"int","defaultValue":"10000","doc":"Application will gracefully wait for this amount of time in Milliseconds, before processing the file, after it sees a file in the directory. This is useful if you dont want to immediately process a file, if the writer has not finished the write-process"},{"name":"sleepTime","class":"int","defaultValue":"1000","doc":"Amount of time in milliseconds, the application has to sleep during graceful wait. This has to be less than the graceTime"},{"name":"statement","class":"java.lang.String","doc":"Using this feature, the file content can be fetched from Oracle DB. An SQL query or a PL/SQL proc with a CURSOR output can be provided. The first column of the query or cursor will be used as the file content. Every row fetched will be dumped into the file with a new-line character as line-separator"}]},{"name":"oracleEndPoint","class":"oracle.fsgbu.models.endpoints.OracleEndPoint","doc":"Oracle EndPoint. This can only be Transport type. The content can be sent to an Oracle PL/SQL Stored Procedure","endPointType":["ORACLE"],"obj":[{"name":"statement","class":"java.lang.String","defaultValue":"begin my_pkg.my_proc(p_input=>:input, p_in_headers=> :headers, p_output=>:output, p_out_headers=>:outputheaders); end;","doc":"A valid Oracle PL/SQL Statement. Following Bind Variables can be used :input (Input Payload) , :output (Output Payload), :headers (Headers in JSON format), :outputcursor (SQL Cursor output), :outputheaders (Ouput Headers in JSON format)"}]},{"name":"shellEndPoint","class":"oracle.fsgbu.models.endpoints.ShellEndPoint","doc":"Shell EndPoint. This can only be Transport Type. An OS shell command can be invoked using this endpoint","endPointType":["SHELL"],"obj":[{"name":"priority","class":"java.lang.String","defaultValue":"HIGH","lov":["HIGH","LOW"],"doc":"Priority for shell, which can be either high or low"}]},{"name":"mqEndPoint","class":"oracle.fsgbu.models.endpoints.MqEndPoint","doc":"IBM MQ EndPoint. This can be a Listener type or Transport Type. For Listener Type Endpoint, the MQ will be constantly watched for arrival of new messages. For Transport Type endpoints, the content will be sent to specific MQ","endPointType":["MQ"],"obj":[{"name":"queueName","class":"java.lang.String","doc":"Queue Name of MQ"}]},{"name":"jmsEndPoint","class":"oracle.fsgbu.models.endpoints.JmsEndPoint","doc":"JMS EndPoint. This can be a Listener type or Transport Type. For Listener Type Endpoint, the JMS Queue will be constantly watched for arrival of new messages. For Transport Type endpoints, the content will be sent to specific JMS Queue","endPointType":["JMS"],"obj":[{"name":"queueName","class":"java.lang.String","doc":"JMS Queue Name"},{"name":"queueConnectionFactory","class":"java.lang.String","doc":"JMS Queue Connection Factory"}]},{"name":"httpEndPoint","class":"oracle.fsgbu.models.endpoints.HttpEndPoint","doc":"HTTP EndPoint. This can be a Listener type or Transport Type. For Listener Type Endpoint, an web server endpoint will be created. For Transport Type endpoints, the content will be sent to specific HTTP URI","endPointType":["HTTP"],"obj":[{"name":"endPointURL","class":"java.lang.String","doc":"HTTP URL Endpoint"},{"name":"httpMethod","class":"java.lang.String","lov":["GET","POST","PUT","PATCH","DELETE"],"defaultValue":"GET","doc":"HTTP Method"},{"name":"timeoutSeconds","class":"int","doc":"Timeout in Seconds. If no Response is recieved from the endpoint within this time, then the request will be aborted"},{"name":"formParams","class":"java.util.List","obj":[{"name":"headerName","class":"java.lang.String"},{"name":"headerValue","class":"java.lang.String"}]}]},{"name":"kafkaEndPoint","class":"oracle.fsgbu.models.endpoints.KafkaEndPoint","doc":"Kafka EndPoint. This can be a Listener type or Transport Type.  For Listener Type Endpoint, the Kafka Topic will be constantly watched for arrival of new messages. For Transport Type endpoints, the content will be sent to specific Kafka Topic","endPointType":["KAFKA"],"obj":[{"name":"groupId","class":"java.lang.String","doc":"Represents the group identifier (groupId) for Kafka consumer group"},{"name":"topic","class":"java.lang.String","doc":"Represents the Kafka topic name"}]},{"name":"jobEndPoint","class":"oracle.fsgbu.models.endpoints.JobEndPoint","doc":"Job EndPoint. This can be used for defining a periodic job. A Quartz scheduler will be used to invoke job at specific cron frequency","endPointType":["JOB"],"obj":[{"name":"jobGroup","class":"java.lang.String","doc":"JOB Group for Quartz Scheduler"},{"name":"cronExpression","class":"java.lang.String","doc":"Specifies the cron expression that represents the periodicity of the job firing"}]},{"name":"additionalProperties","class":"oracle.fsgbu.models.AdditionalProperties","doc":"Additional Properties related to EndPoint Definition","obj":[{"name":"listenerThreads","class":"int"},{"name":"loggingRequired","class":"java.lang.Boolean","lov":[true,false]},{"name":"runAsync","class":"java.lang.Boolean","lov":[true,false]},{"name":"skipOnConcurrency","class":"java.lang.Boolean","lov":[true,false]}]},{"name":"payloadIdentifier","class":"oracle.fsgbu.models.ElementString","doc":"Payload Identifier. Two types of data are involved in an EndPoint invocation. Payload data and Headers data. Using payloadIdentifier we can further derive the payload data from JSON Path of the original payload or from a specific header, or a fixed Payload can be defined","obj":[{"name":"identifier","class":"java.lang.String","doc":"Message Identifier","lov":["jsonPath","header","fixed"]},{"name":"identifierTag","class":"java.lang.String","doc":"Message Identifier Tag"},{"name":"value","class":"java.lang.String","doc":"Message Identifier Value"}]},{"name":"msgCodeIdentifier","class":"oracle.fsgbu.models.ElementString","doc":"Message Code Identifier. We can derive the message from JSON Path of the response payload or response header, or a fixed message code can be defined. Once message code is identified, thenthe payload will be sent to the endpoints specified to the message code section","obj":[{"name":"identifier","class":"java.lang.String","doc":"Message Identifier","lov":["jsonPath","header","fixed"]},{"name":"identifierTag","class":"java.lang.String","doc":"Message Identifier Tag"},{"name":"value","class":"java.lang.String","doc":"Message Identifier Value"}]},{"name":"headers","class":"java.util.List","doc":"List of Header Names Headers to be read for this endpoint execution. The value 'ANY' or 'ALL' can be used to read all the header names","obj":[{"name":"headerName","class":"java.lang.String"},{"name":"headerValue","class":"java.lang.String"}]}]};
meta_connection_static={"obj":[{"name":"authCredialName","class":"java.lang.String","doc":"Authentication Credential Name"},{"name":"oracleConnection","class":"oracle.fsgbu.models.connection.OracleConnection","doc":"Oracle Connection","endPointType":["ORACLE","AQ"],"obj":[{"name":"userName","class":"java.lang.String","doc":"Oracle User Name Credential"},{"name":"password","class":"java.lang.String","doc":"Oracle User Passsword Credential"},{"name":"dbUrl","class":"java.lang.String","doc":"Oracle JDBC URL"},{"name":"initialPoolSize","class":"int","doc":"JDBC Initial Pool Size"},{"name":"maxPoolSize","class":"int","doc":"JDBC Max Pool Size"},{"name":"minPoolSize","class":"int","doc":"JDBC Min Pool Size"},{"name":"oracleJndi","class":"java.lang.String","doc":"If the Connection Pool is defined in Weblogic, JNDI Name can be given in this property"}]},{"name":"httpConnection","class":"oracle.fsgbu.models.connection.HttpConnection","doc":"HTTP Connection","endPointType":["HTTP"],"obj":[{"name":"userName","class":"java.lang.String","doc":"Username credential for getting OAuth Token"},{"name":"password","class":"java.lang.String","doc":"Password credential for getting OAuth Token"},{"name":"authType","class":"java.lang.String","lov":["OAUTH","BASIC","JWT"],"doc":"Authentication type for the endpoint, which can be OAuth, Basic, or JWT"},{"name":"keyUrl","class":"java.lang.String","doc":"OAuth URL"},{"name":"authMethod","class":"java.lang.String","lov":["OAUTH","BASIC","JWT"],"doc":"This is authentication method for OAuth Token URL. Will be usually BASIC"},{"name":"httpMethod","class":"java.lang.String","lov":["GET","POST","PUT","PATCH","DELETE"],"defaultValue":"POST","doc":"This is HTTP method for OAuth Token URL. Will be usually POST"},{"name":"accessToken","class":"java.lang.String","defaultValue":"access-token","doc":"JSON Tag containing Access Token"},{"name":"tokenType","class":"java.lang.String","doc":"Token Type. E.g. Bearer"},{"name":"payload","class":"java.lang.String","doc":"Payload to be sent to OAuth Token URL"},{"name":"timeoutSeconds","class":"int","doc":"Timeout in seconds, after which the token request will be aborted"},{"name":"headers","class":"java.util.List","obj":[{"name":"headerName","class":"java.lang.String"},{"name":"headerValue","class":"java.lang.String"}]},{"name":"formParams","class":"java.util.List","obj":[{"name":"headerName","class":"java.lang.String"},{"name":"headerValue","class":"java.lang.String"}]}]},{"name":"mqConnection","class":"oracle.fsgbu.models.connection.MqConnection","doc":"MQ Connection","endPointType":["MQ"],"obj":[{"name":"userName","class":"java.lang.String","doc":"MQ User Name Credential"},{"name":"password","class":"java.lang.String","doc":"MQ Password Credential"},{"name":"queueManager","class":"java.lang.String","doc":"MQ Queue Manager"},{"name":"channel","class":"java.lang.String","doc":"MQ Channel Name"},{"name":"host","class":"java.lang.String","doc":"MQ Hostname or IP"},{"name":"port","class":"java.lang.String","doc":"MQ Host Port Number"},{"name":"appName","class":"java.lang.String","doc":"Consumer Application Name. will be default to saga"},{"name":"sslCipherSuite","class":"java.lang.String","doc":"MQ SSL Cipher Suite"}]},{"name":"jmsConnection","class":"oracle.fsgbu.models.connection.JmsConnection","doc":"JMS Connection","endPointType":["JMS"],"obj":[{"name":"initialContextFactory","class":"java.lang.String","defaultValue":"weblogic.jndi.WLInitialContextFactory","doc":"Initial Context Factory for the JMS Connection"},{"name":"providerURL","class":"java.lang.String","doc":"JMS Provider URL"}]},{"name":"kafkaConnection","class":"oracle.fsgbu.models.connection.KafkaConnection","doc":"Kafka Connection","endPointType":["KAFKA"],"obj":[{"name":"bootStrapServers","class":"java.lang.String","doc":"Kafka Server URL"},{"name":"kafkaProperties","class":"java.lang.String","doc":"Full path to Kafka Properties file"}]}]};