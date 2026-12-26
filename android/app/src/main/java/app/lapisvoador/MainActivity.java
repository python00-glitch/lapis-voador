package app.lapisvoador;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.text.InputType;
import android.util.Base64;
import android.graphics.Rect;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

/** Janela do Lápis Voador: mostra o app publicado e empresta câmera, microfone, compartilhar e galeria. */
public class MainActivity extends Activity {
    private static final int ASK_MEDIA = 1, ASK_STORAGE = 2;
    private static final int INK = 0xFF2A1238, YELLOW = 0xFFFFC52E, PINK = 0xFFF2647A;

    WebView web;
    EditText field;
    private String current;
    private boolean failed;
    private long lastBack;
    private PermissionRequest pending;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_VOICE_CALL);
        if (!openShared(getIntent())) start();
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openShared(intent);
    }

    private SharedPreferences prefs() { return getSharedPreferences("app", MODE_PRIVATE); }

    private String server() {
        String fixed = Links.origin(getString(R.string.servidor));
        return fixed != null ? fixed : prefs().getString("servidor", null);
    }

    private void start() {
        String s = server();
        if (s == null) askLink(null); else open(s);
    }

    private boolean openShared(Intent i) {
        if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return false;
        String link = Links.parse(i.getStringExtra(Intent.EXTRA_TEXT));
        String s = server();
        if (link == null) return false;
        // Outro app não troca o endereço em silêncio: o link desconhecido vai para a tela, à espera de um toque.
        if (s != null && Links.same(link, s)) open(link); else askLink(link);
        return true;
    }

    // ---------- tela do link ----------
    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private TextView text(String s, int size, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s); t.setTextSize(size); t.setTextColor(INK);
        if (bold) t.setTypeface(Typeface.create("sans-serif-black", Typeface.NORMAL));
        return t;
    }

    private Button button(String s, int color) {
        Button b = new Button(this);
        b.setText(s); b.setAllCaps(false); b.setTextSize(20); b.setTextColor(INK);
        b.setTypeface(Typeface.DEFAULT_BOLD); b.setMinHeight(dp(56));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(color);
        bg.setCornerRadii(new float[] {dp(20), dp(26), dp(26), dp(18), dp(18), dp(28), dp(28), dp(20)});
        b.setBackground(bg);
        return b;
    }

    private void add(LinearLayout box, View v, int top) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        p.topMargin = dp(top);
        box.addView(v, p);
    }

    private LinearLayout page(String title, String body) {
        closeWeb();
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_VERTICAL);
        box.setPadding(dp(24), dp(24), dp(24), dp(24));
        TextView t = text(title, 38, true);
        t.setTextColor(Color.WHITE);
        add(box, t, 0);
        add(box, text(body, 18, false), 12);
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(PINK);
        scroll.setFillViewport(true);
        scroll.addView(box);
        setContentView(scroll);
        return box;
    }

    private void askLink(String filled) {
        LinearLayout box = page("Lápis Voador", "Cole o link do convite ou o endereço do app. Um adulto faz isso uma vez só.");
        field = new EditText(this);
        field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        field.setHint("https://"); field.setTextColor(INK); field.setTextSize(18); field.setBackgroundColor(Color.WHITE);
        field.setPadding(dp(14), dp(14), dp(14), dp(14)); field.setSingleLine(true);
        if (filled != null) field.setText(filled);
        add(box, field, 20);
        Button go = button("Abrir", YELLOW);
        go.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { useTyped(field.getText().toString()); }
        });
        add(box, go, 16);
    }

    void useTyped(String typed) {
        String link = Links.parse(typed);
        if (link == null) { toast("Este link não parece certo. Ele começa com https://"); return; }
        prefs().edit().putString("servidor", Links.origin(link)).apply();
        open(link);
    }

    private void showFailure() {
        final String retry = current;
        LinearLayout box = page("Sem conexão", "Não deu para abrir o Lápis Voador. Confira a internet e tente de novo.");
        Button again = button("Tentar de novo", YELLOW);
        again.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { open(retry); } });
        add(box, again, 20);
        if (Links.origin(getString(R.string.servidor)) == null) {
            Button other = button("Usar outro link", Color.WHITE);
            other.setOnClickListener(new View.OnClickListener() { @Override public void onClick(View v) { askLink(null); } });
            add(box, other, 12);
        }
    }

    // ---------- o app ----------
    private void closeWeb() {
        if (web == null) return;
        web.stopLoading(); web.destroy(); web = null; pending = null; cheia = false; barras(); travar(false);
    }

    private void open(String url) {
        closeWeb();
        current = url; failed = false;
        web = new WebView(this);
        web.setBackgroundColor(PINK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "LapisAndroid");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        setContentView(web);
        web.loadUrl(url);
    }

    private final class Client extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String url = r.getUrl().toString();
            if (Links.same(url, current)) return false;
            if (r.isForMainFrame() && "https".equals(r.getUrl().getScheme())) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { /* sem navegador */ }
            }
            return true;
        }
        @Override public void onReceivedError(final WebView v, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame() || failed) return;
            failed = true;
            v.post(new Runnable() { @Override public void run() { if (v == web) showFailure(); } });
        }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v == web) showFailure();
            return true;
        }
    }

    private final class Chrome extends WebChromeClient {
        @Override public void onPermissionRequest(PermissionRequest r) {
            // Câmera e microfone só para o endereço do app.
            if (!Links.same(r.getOrigin().toString(), current)) { r.deny(); return; }
            List<String> missing = new ArrayList<>();
            for (String res : r.getResources()) {
                String p = permissionFor(res);
                if (p != null && checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) missing.add(p);
            }
            if (missing.isEmpty()) { answer(r); return; }
            if (pending != null) pending.deny();
            pending = r;
            requestPermissions(missing.toArray(new String[0]), ASK_MEDIA);
        }
        @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (pending == r) pending = null; }
    }

    private static String permissionFor(String res) {
        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) return Manifest.permission.CAMERA;
        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) return Manifest.permission.RECORD_AUDIO;
        return null;
    }

    private void answer(PermissionRequest r) {
        // Tudo ou nada: se faltar uma, o app web tenta de novo só com a outra.
        for (String res : r.getResources()) {
            String p = permissionFor(res);
            if (p == null || checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) { r.deny(); return; }
        }
        r.grant(r.getResources());
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code == ASK_MEDIA && pending != null) { PermissionRequest r = pending; pending = null; answer(r); }
        if (code == ASK_STORAGE) {
            boolean ok = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
            toast(ok ? "Agora toque em Salvar desenho de novo." : "Sem permissão para salvar a imagem.");
        }
    }

    // Um toque sem querer em "voltar" não derruba a chamada.
    @Override public void onBackPressed() {
        if (sala) { toast("Para sair da sala, toque no lápis e segure o cadeado."); return; }
        long now = System.currentTimeMillis();
        if (web == null || now - lastBack < 2000) { super.onBackPressed(); return; }
        lastBack = now;
        toast("Toque em voltar mais uma vez para sair.");
    }

    @Override protected void onDestroy() { closeWeb(); super.onDestroy(); }

    void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }

    // ---------- o que a página pode pedir ----------
    // Durante a chamada, as barras do sistema somem; um deslize na borda traz de volta por um instante.
    private boolean cheia;
    private void barras() {
        final View tela = getWindow().getDecorView();
        // Em tela cheia, um traço que começa na borda é desenho, não o gesto de voltar.
        if (Build.VERSION.SDK_INT >= 29) tela.setSystemGestureExclusionRects(cheia
            ? java.util.Collections.singletonList(new Rect(0, 0, tela.getWidth(), tela.getHeight())) : new ArrayList<Rect>());
        tela.setSystemUiVisibility(!cheia ? 0 : View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) barras(); }

    @Override public void onConfigurationChanged(android.content.res.Configuration c) {
        super.onConfigurationChanged(c);
        getWindow().getDecorView().post(new Runnable() { @Override public void run() { barras(); } });
    }

    // Fixação de tela do Android: ele mostra um aviso e a pessoa confirma. Sair do app fica bloqueado até soltar.
    private boolean sala;
    boolean travada() {
        return ((android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE)).getLockTaskModeState() != android.app.ActivityManager.LOCK_TASK_MODE_NONE;
    }
    private void travar(boolean sim) {
        sala = sim;
        try {
            if (sim && !travada()) startLockTask(); else if (!sim && travada()) stopLockTask();
        } catch (RuntimeException e) { /* o app não está na frente ou o aparelho não deixa: segue sem travar */ }
    }

    final class Bridge {
        @JavascriptInterface public boolean travada() { return MainActivity.this.travada(); }
        @JavascriptInterface public void travar(final boolean sim) {
            runOnUiThread(new Runnable() { @Override public void run() { MainActivity.this.travar(sim); } });
        }

        @JavascriptInterface public void telaCheia(final boolean sim) {
            runOnUiThread(new Runnable() { @Override public void run() { cheia = sim; barras(); } });
        }

        @JavascriptInterface public void share(final String text) {
            runOnUiThread(new Runnable() { @Override public void run() {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, "Enviar convite"));
            } });
        }

        @JavascriptInterface public void saveImage(String base64) {
            String msg;
            try {
                if (Build.VERSION.SDK_INT < 29 && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                    runOnUiThread(new Runnable() { @Override public void run() {
                        requestPermissions(new String[] {Manifest.permission.WRITE_EXTERNAL_STORAGE}, ASK_STORAGE);
                    } });
                    return;
                }
                savePng(Base64.decode(base64, Base64.DEFAULT));
                msg = "Desenho salvo na galeria.";
            } catch (Exception e) {
                msg = "Não deu para salvar o desenho. Confira o espaço do aparelho.";
            }
            final String m = msg;
            runOnUiThread(new Runnable() { @Override public void run() { toast(m); } });
        }
    }

    private void savePng(byte[] png) throws Exception {
        ContentValues v = new ContentValues();
        v.put(MediaStore.Images.Media.DISPLAY_NAME, "lapis-voador-" + System.currentTimeMillis() + ".png");
        v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
        if (Build.VERSION.SDK_INT >= 29) v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Lápis Voador");
        Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new java.io.IOException("galeria");
        try (OutputStream out = getContentResolver().openOutputStream(uri)) {
            out.write(png);
        } catch (Exception e) {
            getContentResolver().delete(uri, null, null);
            throw e;
        }
    }
}
