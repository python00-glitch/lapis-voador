package app.lapisvoador;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.webkit.PermissionRequest;
import java.util.Arrays;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowToast;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class AppTest {
    static final String SALA = "https://lapis.exemplo.com/s/abc234";

    static MainActivity launch(Intent i) { return Robolectric.buildActivity(MainActivity.class, i).setup().get(); }
    static Intent shared(String text) { return new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text); }

    static class Ask extends PermissionRequest {
        final String origin; final String[] res; String[] granted; boolean denied;
        Ask(String origin, String... res) { this.origin = origin; this.res = res; }
        @Override public Uri getOrigin() { return Uri.parse(origin); }
        @Override public String[] getResources() { return res; }
        @Override public void grant(String[] r) { granted = r; }
        @Override public void deny() { denied = true; }
    }
    static final String CAM = PermissionRequest.RESOURCE_VIDEO_CAPTURE, MIC = PermissionRequest.RESOURCE_AUDIO_CAPTURE;

    @Test public void entendeLinks() {
        assertLinks("Vem desenhar com a gente! " + SALA, SALA);
        assertLinks("lapis.exemplo.com", "https://lapis.exemplo.com");
        assertLinks("https://lapis.exemplo.com/outra?x=1", "https://lapis.exemplo.com");
        assertLinks("http://lapis.exemplo.com", null);
        assertLinks("javascript:alert(1)", null);
        assertLinks("https://bom.com@mau.com/s/abc", null);
        assertLinks("oi", null);
        assertFalse(Links.same("https://a.com.mau.com", "https://a.com"));
    }
    static void assertLinks(String in, String out) { assertEquals(out, Links.parse(in)); }

    @Test public void primeiraVezPedeLinkELembraDepois() {
        MainActivity a = launch(null);
        assertNull(a.web);
        a.useTyped("oi");
        assertNull(a.web);
        a.useTyped(SALA);
        assertEquals(SALA, shadowOf(a.web).getLastLoadedUrl());
        assertEquals("https://lapis.exemplo.com", shadowOf(launch(null).web).getLastLoadedUrl());
    }

    @Test public void linkCompartilhadoDesconhecidoEsperaConfirmacao() {
        MainActivity a = launch(shared("Vem! " + SALA));
        assertNull(a.web);
        assertEquals(SALA, a.field.getText().toString());
        a.useTyped(a.field.getText().toString());
        assertEquals(SALA, shadowOf(launch(shared(SALA)).web).getLastLoadedUrl());
        assertNull(launch(shared("https://mau.com/s/abc")).web);
    }

    @Test public void cameraSoParaOAppEComPermissao() {
        MainActivity a = launch(null);
        a.useTyped(SALA);
        android.webkit.WebChromeClient c = shadowOf(a.web).getWebChromeClient();
        Ask bad = new Ask("https://mau.com", CAM);
        c.onPermissionRequest(bad);
        assertTrue(bad.denied);

        Ask ask = new Ask("https://lapis.exemplo.com/", CAM, MIC);
        c.onPermissionRequest(ask);
        assertNull(ask.granted);
        assertEquals(Arrays.asList(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO),
            Arrays.asList(shadowOf(a).getLastRequestedPermission().requestedPermissions));
        shadowOf(a.getApplication()).grantPermissions(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO);
        a.onRequestPermissionsResult(1, new String[] {Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO}, new int[] {0, 0});
        assertArrayEquals(new String[] {CAM, MIC}, ask.granted);
    }

    @Test public void semCameraPermitidaAPaginaRecebeNegacao() {
        MainActivity a = launch(null);
        a.useTyped(SALA);
        Ask ask = new Ask("https://lapis.exemplo.com/", CAM, MIC);
        shadowOf(a.web).getWebChromeClient().onPermissionRequest(ask);
        shadowOf(a.getApplication()).grantPermissions(Manifest.permission.RECORD_AUDIO);
        a.onRequestPermissionsResult(1, new String[] {Manifest.permission.CAMERA}, new int[] {-1});
        assertTrue(ask.denied);
    }

    @Test public void voltarUmaVezNaoFecha() {
        MainActivity a = launch(null);
        a.useTyped(SALA);
        a.onBackPressed();
        assertFalse(a.isFinishing());
        assertTrue(ShadowToast.getTextOfLatestToast().contains("mais uma vez"));
        a.onBackPressed();
        assertTrue(a.isFinishing());
    }

    @Test public void naSalaTravaEVoltarNaoSai() {
        MainActivity a = launch(null);
        a.useTyped(SALA);
        a.new Bridge().travar(true);
        shadowOf(android.os.Looper.getMainLooper()).idle();
        assertTrue(a.travada());
        for (int i = 0; i < 3; i++) a.onBackPressed();
        assertFalse(a.isFinishing());
        assertTrue(ShadowToast.getTextOfLatestToast().contains("cadeado"));
        a.new Bridge().travar(false);
        shadowOf(android.os.Looper.getMainLooper()).idle();
        assertFalse(a.travada());
    }

    @Test public void compartilharAbreAEscolhaDoAndroid() {
        MainActivity a = launch(null);
        a.new Bridge().share("oi " + SALA);
        shadowOf(android.os.Looper.getMainLooper()).idle();
        assertEquals(Intent.ACTION_CHOOSER, shadowOf(a).getNextStartedActivity().getAction());
    }
}
