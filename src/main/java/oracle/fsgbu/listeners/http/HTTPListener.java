package oracle.fsgbu.listeners.http;

import com.fasterxml.jackson.core.JsonProcessingException;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.servlet.http.HttpServletRequest;
import oracle.fsgbu.app.ApplicationShutdownHook;
import oracle.fsgbu.handler.EventHandler;
import oracle.fsgbu.utils.ApplicationUtil;
import oracle.fsgbu.utils.EventCodes;
import oracle.fsgbu.utils.StartupConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.RequestEntity;
import org.springframework.http.ResponseEntity;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping(value = {"/http"}, headers = {"Accept=*/*"})
public class HTTPListener {
    private static final Logger logger = LoggerFactory.getLogger(HTTPListener.class);
    private static final Set<String> HOP_BY_HOP_HEADERS = new HashSet<String>(Arrays.asList(
            "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
            "te", "trailer", "transfer-encoding", "upgrade", "content-length",
            "content-encoding"));

    @GetMapping(value = {"/health"}, produces = {"application/json; charset=UTF-8"})
    public String health() {
        logger.info("Health Check");
        return "{\"status\":\"ok\"}";
    }

    @GetMapping(value = {"/**"})
    public ResponseEntity<String> httpListnerGetEndPoint(RequestEntity<String> requestEntity,
            HttpServletRequest request, @RequestHeader Map<String, String> reqHeaders,
            @RequestParam Map<String, String> reqParam) {
        return httpListnerEndPoint(requestEntity, request, reqHeaders, reqParam);
    }

    @PostMapping(value = {"/**"})
    public ResponseEntity<String> httpListnerPostEndPoint(RequestEntity<String> requestEntity,
            HttpServletRequest request, @RequestHeader Map<String, String> reqHeaders,
            @RequestParam Map<String, String> reqParam) {
        return httpListnerEndPoint(requestEntity, request, reqHeaders, reqParam);
    }

    public ResponseEntity<String> httpListnerEndPoint(RequestEntity<String> requestEntity,
            HttpServletRequest request, Map<String, String> reqHeaders, Map<String, String> reqParam) {
        logger.info("RequestEntity URL {}", request.getRequestURI());
        String endPointName = "";
        Map<String, String> httpListeners = StartupConfig.getHttpListeners();
        Map<String, String> headers = reqHeaders;
        HashMap<String, String> pathVars = new HashMap<String, String>();
        if (httpListeners != null) {
            logger.info("httpListeners is not null, {}", httpListeners.size());
            endPointName = httpListeners.get(request.getRequestURI() + "#" + request.getMethod());
            if (ApplicationUtil.isEmptyString(endPointName)) {
                for (Map.Entry<String, String> entry : httpListeners.entrySet()) {
                    String[] parts = entry.getKey().split("#");
                    if (parts.length != 2 || !parts[1].equals(request.getMethod())) {
                        continue;
                    }
                    Matcher matcher = Pattern.compile(parts[0].replaceAll("\\{[^/]+\\}", "([^/]+)"))
                            .matcher(request.getRequestURI());
                    if (!matcher.matches()) {
                        continue;
                    }
                    endPointName = entry.getValue();
                    String[] configParts = parts[0].split("/");
                    String[] requestParts = request.getRequestURI().split("/");
                    for (int i = 0; i < configParts.length; i++) {
                        if (configParts[i].startsWith("{") && configParts[i].endsWith("}")) {
                            pathVars.put(configParts[i].substring(1, configParts[i].length() - 1), requestParts[i]);
                        }
                    }
                    break;
                }
            }
        }
        if (ApplicationUtil.isEmptyString(endPointName)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "NOT FOUND (CODE 404)\n");
        }
        if (ApplicationShutdownHook.getEndPointStatus(endPointName).equalsIgnoreCase("STOPPED")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "NOT FOUND (CODE 404)\n");
        }

        HTTPHeaders httpHeaders = new HTTPHeaders();
        headers = httpHeaders.updateHeader(reqParam, headers);
        headers = httpHeaders.updateHeader(pathVars, headers);
        // These headers describe the incoming client -> SAGA connection and
        // must not be forwarded when SAGA calls an external HTTP endpoint.
        // In particular, a forwarded Host header makes the external server
        // receive the SAGA host name rather than its own host name.
        for (String header : HOP_BY_HOP_HEADERS) {
            removeHeaderIgnoreCase(headers, header);
        }
        removeHeaderIgnoreCase(headers, "Host");
        removeHeaderIgnoreCase(headers, "Accept-Encoding");
        try {
            // A GET request normally has no body.  The HTTP transport builds a
            // StringEntity from this value, which rejects null, so normalize it
            // to an empty payload before passing it to the event handler.
            String requestBody = requestEntity.getBody();
            if (requestBody == null) {
                requestBody = "";
            }
            Map<String, Object> response = new EventHandler().processMessage(endPointName,
                    requestBody, headers);
            return process(ApplicationUtil.getRespHeaders(response), ApplicationUtil.getRespPayload(response));
        } catch (JsonProcessingException e) {
            ApplicationUtil.logError(endPointName, EventCodes.httpListenerError, e, endPointName);
            return new ResponseEntity<String>(null, null, 500);
        }
    }

    public ResponseEntity<String> process(Map<String, String> respHeaders, String respPayload) {
        HttpHeaders httpRespHeaders = new HttpHeaders();
        int respCode = getResponseCode(respHeaders);
        if (respCode == 500) {
            return new ResponseEntity<String>(respPayload, httpRespHeaders, respCode);
        }
        if (respHeaders != null) {
            for (Map.Entry<String, String> entry : respHeaders.entrySet()) {
                String headerName = entry.getKey();
                if ("saga_http_resp_code".equalsIgnoreCase(headerName)) {
                    respCode = Integer.parseInt(entry.getValue());
                } else if (headerName != null && !HOP_BY_HOP_HEADERS.contains(headerName.toLowerCase())) {
                    httpRespHeaders.set(headerName, entry.getValue());
                }
            }
        }
        return new ResponseEntity<String>(respPayload, httpRespHeaders, respCode);
    }

    public int getResponseCode(Map<String, String> respHeaders) {
        if (respHeaders != null && "F".equals(respHeaders.get("saga_parent_message_stat"))) {
            logger.info("HTTP Processing has returned Failure");
            return 500;
        }
        return 200;
    }

    private void removeHeaderIgnoreCase(Map<String, String> headers, String headerName) {
        headers.keySet().removeIf(key -> key.equalsIgnoreCase(headerName));
    }
}
