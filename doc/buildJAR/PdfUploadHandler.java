package com.pbb.saga;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Base64;
import java.util.Map;
import java.util.HashMap;
import javax.naming.InitialContext;
import javax.sql.DataSource;

/** SAGA Java endpoint: JSON FILENAME/FILEDATA (Base64) -> Oracle BLOB. Java 11. */
public class PdfUploadHandler {
    private static final int MAX_PDF_BYTES = 15 * 1024 * 1024;
    private static final Path TEST_DIR = Paths.get("/u01/app/SAGA/filetest");

    // Instance method. Verify signature against JavaProcessor if your SAGA version differs.
    public Map<String, Object> process(Map<String, Object> request) {
        Map<String, Object> response = new HashMap<>();
        response.put("RESPONSE_HEADERS", new HashMap<String, String>());
        try {
            Object body = request.get("REQUEST_PAYLOAD");
            if (body == null) throw new IllegalArgumentException("REQUEST_PAYLOAD is missing");
            String payload = String.valueOf(body);
            String name = jsonString(payload, "FILENAME");
            String encoded = jsonString(payload, "FILEDATA");
            if (name == null || name.isEmpty() || name.length() > 255) {
                throw new IllegalArgumentException("FILENAME is required (max 255 chars)");
            }
            if (name.contains("/") || name.contains("\\") || name.equals(".") || name.equals("..") || name.indexOf(0) >= 0) {
                throw new IllegalArgumentException("Unsafe FILENAME");
            }
            if (encoded == null || encoded.isEmpty()) {
                throw new IllegalArgumentException("FILEDATA is required");
            }
            if (encoded.length() > ((MAX_PDF_BYTES + 2L) / 3L) * 4L + 4L) {
                throw new IllegalArgumentException("PDF exceeds 15 MiB");
            }
            byte[] pdf = Base64.getDecoder().decode(encoded);
            if (pdf.length < 5 || pdf.length > MAX_PDF_BYTES ||
                pdf[0] != '%' || pdf[1] != 'P' || pdf[2] != 'D' ||
                pdf[3] != 'F' || pdf[4] != '-') {
                throw new IllegalArgumentException("Invalid PDF or PDF exceeds 15 MiB");
            }

            // Save a local test copy first, with a unique name to avoid overwriting files.
            Files.createDirectories(TEST_DIR);
            Path testFile = Files.createTempFile(TEST_DIR, "saga-pdf-", ".pdf");
            try {
                Files.write(testFile, pdf);
            } catch (Exception writeError) {
                Files.deleteIfExists(testFile);
                throw writeError;
            }
            System.out.println("PdfUploadHandler: test PDF saved at " + testFile);

            DataSource ds = (DataSource) new InitialContext().lookup("jdbc/SAGA_PBB");
            String sql = "INSERT INTO SAGA_FILES " +
                    "(FILE_NAME, MIME_TYPE, FILE_SIZE, FILE_DATA, CREATED_AT) " +
                    "VALUES (?, ?, ?, ?, SYSTIMESTAMP)";
            Long id = null;
            try (Connection connection = ds.getConnection();
                 PreparedStatement ps = connection.prepareStatement(sql, new String[]{"ID"})) {
                ps.setString(1, name);
                ps.setString(2, "application/pdf");
                ps.setLong(3, pdf.length);
                ps.setBytes(4, pdf);
                int count = ps.executeUpdate();
                if (count != 1) throw new SQLException("INSERT affected " + count + " rows");
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    if (keys.next()) id = keys.getLong(1);
                }
            }
            response.put("RESPONSE_PAYLOAD", "{\"status\":\"SUCCESS\",\"file_id\":"
                    + (id == null ? "null" : id.toString())
                    + ",\"file_name\":\"" + escape(name) + "\",\"file_size\":" + pdf.length
                    + ",\"test_file\":\"" + escape(testFile.toString()) + "\"}");
            return response;
        } catch (Exception e) {
            // Log only error type/message; never log PDF or Base64 content.
            System.err.println("PdfUploadHandler: " + e.getClass().getName() + ": " + e.getMessage());
            e.printStackTrace(System.err);
            response.put("RESPONSE_PAYLOAD", "{\"status\":\"ERROR\",\"message\":\"" + escape(e.getClass().getSimpleName() + ": " + e.getMessage()) + "\"}");
            return response;
        }
    }

    /** Minimal strict JSON string reader; avoids regex recursion on large Base64. */
    private static String jsonString(String json, String wanted) {
        if (json == null) throw new IllegalArgumentException("Empty JSON payload");
        int i = 0, n = json.length();
        while (i < n && Character.isWhitespace(json.charAt(i))) i++;
        if (i >= n || json.charAt(i++) != '{') throw new IllegalArgumentException("Expected JSON object");
        while (true) {
            while (i < n && Character.isWhitespace(json.charAt(i))) i++;
            if (i < n && json.charAt(i) == '}') break;
            if (i >= n || json.charAt(i) != '"') throw new IllegalArgumentException("Invalid JSON key");
            ParseResult key = readQuoted(json, i);
            i = key.end;
            while (i < n && Character.isWhitespace(json.charAt(i))) i++;
            if (i >= n || json.charAt(i++) != ':') throw new IllegalArgumentException("Missing colon");
            while (i < n && Character.isWhitespace(json.charAt(i))) i++;
            if (i >= n || json.charAt(i) != '"') throw new IllegalArgumentException("Expected JSON string value");
            ParseResult value = readQuoted(json, i);
            i = value.end;
            if (wanted.equals(key.value)) return value.value;
            while (i < n && Character.isWhitespace(json.charAt(i))) i++;
            if (i < n && json.charAt(i) == ',') { i++; continue; }
            if (i < n && json.charAt(i) == '}') break;
            throw new IllegalArgumentException("Invalid JSON separator");
        }
        return null;
    }

    private static ParseResult readQuoted(String s, int start) {
        StringBuilder out = new StringBuilder();
        for (int i = start + 1; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"') return new ParseResult(out.toString(), i + 1);
            if (c == '\\') {
                if (++i >= s.length()) throw new IllegalArgumentException("Invalid JSON escape");
                char e = s.charAt(i);
                switch (e) {
                    case '"': case '\\': case '/': out.append(e); break;
                    case 'n': out.append('\n'); break;
                    case 'r': out.append('\r'); break;
                    case 't': out.append('\t'); break;
                    case 'b': out.append('\b'); break;
                    case 'f': out.append('\f'); break;
                    case 'u':
                        if (i + 4 >= s.length()) throw new IllegalArgumentException("Invalid unicode escape");
                        try { out.append((char) Integer.parseInt(s.substring(i + 1, i + 5), 16)); }
                        catch (NumberFormatException ex) { throw new IllegalArgumentException("Invalid unicode escape"); }
                        i += 4; break;
                    default: throw new IllegalArgumentException("Invalid JSON escape");
                }
            } else {
                if (c < 0x20) throw new IllegalArgumentException("Invalid JSON control character");
                out.append(c);
            }
        }
        throw new IllegalArgumentException("Unterminated JSON string");
    }

    private static String escape(String s) {
        if (s == null) return "";
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': b.append("\\\""); break;
                case '\\': b.append("\\\\"); break;
                case '\n': b.append("\\n"); break;
                case '\r': b.append("\\r"); break;
                case '\t': b.append("\\t"); break;
                default: if (c < 32) b.append(String.format("\\u%04x", (int)c)); else b.append(c);
            }
        }
        return b.toString();
    }

    private static class ParseResult {
        final String value;
        final int end;
        ParseResult(String value, int end) { this.value = value; this.end = end; }
    }
    /**
     * SAGA scandir endpoint: REQUEST_PAYLOAD contains plain Base64 PDF.
     * The original process(Map) method above is intentionally unchanged.
     */
    public Map<String, Object> processscanfile(Map<String, Object> request) {
        Map<String, Object> response = new HashMap<>();
        response.put("RESPONSE_HEADERS", new HashMap<String, String>());
        try {
            if (request == null) throw new IllegalArgumentException("Request is null");
            Object raw = request.get("REQUEST_PAYLOAD");
            if (!(raw instanceof String) || ((String) raw).trim().isEmpty()) {
                throw new IllegalArgumentException("ScanDir REQUEST_PAYLOAD is missing");
            }
            String encoded = ((String) raw).trim();
            if (encoded.length() > ((MAX_PDF_BYTES + 2L) / 3L) * 4L + 4L) {
                throw new IllegalArgumentException("PDF exceeds 15 MiB");
            }
            byte[] pdf = Base64.getDecoder().decode(encoded);
            if (pdf.length < 5 || pdf.length > MAX_PDF_BYTES ||
                    pdf[0] != '%' || pdf[1] != 'P' || pdf[2] != 'D' ||
                    pdf[3] != 'F' || pdf[4] != '-') {
                throw new IllegalArgumentException("Invalid PDF or PDF exceeds 15 MiB");
            }

            // FileWatcherListener places file_name in the headers map passed
            // to EventHandler; JavaProcessor exposes it as REQUEST_HEADERS.
            String sourceName = scanFileHeader(request, "file_name");
            String name;
            if (sourceName == null || sourceName.trim().isEmpty()) {
                // Do not fail the upload solely because a pipeline stripped metadata.
                name = "scandir-" + java.util.UUID.randomUUID() + ".pdf";
                System.err.println("PdfUploadHandler.processscanfile: file_name metadata missing; using " + name);
            } else {
                // file_name is the absolute original path; only keep basename.
                name = sourceName.replace('\\', '/');
                name = name.substring(name.lastIndexOf('/') + 1);
                if (name.isEmpty() || name.equals(".") || name.equals("..") ||
                        name.length() > 255 || name.indexOf(0) >= 0 ||
                        !name.toLowerCase(java.util.Locale.ROOT).endsWith(".pdf")) {
                    throw new IllegalArgumentException("Invalid ScanDir PDF file_name");
                }
            }

            Files.createDirectories(TEST_DIR);
            Path testFile = Files.createTempFile(TEST_DIR, "saga-scan-", ".pdf");
            try {
                Files.write(testFile, pdf);
            } catch (Exception writeError) {
                Files.deleteIfExists(testFile);
                throw writeError;
            }
            System.out.println("PdfUploadHandler.processscanfile: test PDF saved at " + testFile);

            DataSource ds = (DataSource) new InitialContext().lookup("jdbc/SAGA_PBB");
            String sql = "INSERT INTO SAGA_FILES " +
                    "(FILE_NAME, MIME_TYPE, FILE_SIZE, FILE_DATA, CREATED_AT) " +
                    "VALUES (?, ?, ?, ?, SYSTIMESTAMP)";
            Long id = null;
            try (Connection connection = ds.getConnection();
                 PreparedStatement ps = connection.prepareStatement(sql, new String[]{"ID"})) {
                ps.setString(1, name);
                ps.setString(2, "application/pdf");
                ps.setLong(3, pdf.length);
                ps.setBytes(4, pdf);
                int count = ps.executeUpdate();
                if (count != 1) throw new SQLException("INSERT affected " + count + " rows");
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    if (keys.next()) id = keys.getLong(1);
                }
            }
            response.put("RESPONSE_PAYLOAD", "{\"status\":\"SUCCESS\",\"file_id\":"
                    + (id == null ? "null" : id.toString())
                    + ",\"file_name\":\"" + escape(name) + "\",\"file_size\":" + pdf.length
                    + ",\"test_file\":\"" + escape(testFile.toString()) + "\"}");
            return response;
        } catch (Exception e) {
            System.err.println("PdfUploadHandler.processscanfile: " + e.getClass().getName() + ": " + e.getMessage());
            e.printStackTrace(System.err);
            response.put("RESPONSE_PAYLOAD", "{\"status\":\"ERROR\",\"message\":\""
                    + escape(e.getClass().getSimpleName() + ": " + e.getMessage()) + "\"}");
            return response;
        }
    }

    private static String scanFileHeader(Map<String, Object> request, String key) {
        Object obj = request.get("REQUEST_HEADERS");
        if (!(obj instanceof Map)) return null;
        Map<?, ?> headers = (Map<?, ?>) obj;
        for (Map.Entry<?, ?> e : headers.entrySet()) {
            if (e.getKey() != null && key.equalsIgnoreCase(String.valueOf(e.getKey()))) {
                return e.getValue() == null ? null : String.valueOf(e.getValue());
            }
        }
        return null;
    }

}
