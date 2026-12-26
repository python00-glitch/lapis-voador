package app.lapisvoador;

import java.net.URI;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Entende o que a pessoa colou: um endereço ou uma mensagem inteira com o convite no meio. */
final class Links {
    private static final Pattern URL = Pattern.compile("https?://\\S+", Pattern.CASE_INSENSITIVE);
    private static final Pattern HOST = Pattern.compile("^[a-z0-9.-]+\\.[a-z]{2,}(:\\d+)?(/\\S*)?$", Pattern.CASE_INSENSITIVE);
    private static final Pattern ROOM = Pattern.compile("^/s/[a-z0-9]+/?$");

    private Links() {}

    /** Devolve "https://host" ou "https://host/s/sala"; null se não houver endereço seguro. */
    static String parse(String text) {
        if (text == null) return null;
        text = text.trim();
        Matcher m = URL.matcher(text);
        String raw = m.find() ? m.group() : HOST.matcher(text).matches() ? "https://" + text : null;
        if (raw == null) return null;
        try {
            URI u = new URI(raw.replaceAll("[).,!?\"'>]+$", ""));
            if (!"https".equalsIgnoreCase(u.getScheme()) || u.getHost() == null || u.getUserInfo() != null) return null;
            String base = "https://" + u.getHost().toLowerCase(java.util.Locale.ROOT) + (u.getPort() > 0 && u.getPort() != 443 ? ":" + u.getPort() : "");
            String path = u.getPath() == null ? "" : u.getPath();
            return ROOM.matcher(path).matches() ? base + path : base;
        } catch (java.net.URISyntaxException e) {
            return null;
        }
    }

    static String origin(String url) {
        String p = parse(url);
        return p == null ? null : p.replaceFirst("(https://[^/]+).*", "$1");
    }

    static boolean same(String a, String b) {
        String x = origin(a);
        return x != null && x.equals(origin(b));
    }
}
