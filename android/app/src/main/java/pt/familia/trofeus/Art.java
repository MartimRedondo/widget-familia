package pt.familia.trofeus;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.DashPathEffect;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import java.util.ArrayList;
import java.util.List;

/** Desenha a vitrine do widget numa imagem, para ficar igual em qualquer tamanho. Medidas em dp. */
final class Art {
    private static final int BACK = 0xFF214A3C, WOOD = 0xFFB9834F, LIP = 0xFF94623A, PLATE = 0xFFF0D28A, INK = 0xFF3A2A0C, CREAM = 0xFFFFF3D0, SNOW = 0xFFF5F3EA;

    private final Context c;
    private final float d;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Typeface serif, regular, bold;
    private Canvas g;

    Art(Context c, float density) {
        this.c = c;
        d = density;
        serif = Typeface.createFromAsset(c.getAssets(), "serif.ttf");
        regular = Typeface.createFromAsset(c.getAssets(), "regular.ttf");
        bold = Typeface.createFromAsset(c.getAssets(), "bold.ttf");
    }

    static String size(float w, float h) {
        return w < 110 || h < 110 ? "1x1" : w < 240 ? "2x2" : h < 270 ? "4x2" : "4x4";
    }

    Bitmap draw(float w, float h, float radius, Trophies.View v) {
        String size = size(w, h);
        Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(w * d)), Math.max(1, Math.round(h * d)), Bitmap.Config.ARGB_8888);
        g = new Canvas(b);
        float f = size.equals("1x1") ? 4 : 5;
        round(0, 0, w, h, radius, WOOD);
        Path in = new Path();
        in.addRoundRect(new RectF(f * d, f * d, (w - f) * d, (h - f) * d), Math.max(0, radius - f) * d, Math.max(0, radius - f) * d, Path.Direction.CW);
        g.clipPath(in);
        rect(f, f, w - f, h - f, BACK);
        float iw = w - 2 * f, ih = h - 2 * f;
        if (size.equals("1x1")) {
            image("glow", f, f, iw, ih);
            trophy(v.slots[0], f, f + 5, iw, ih - 5);
        } else if (size.equals("2x2")) {
            float s = clamp(Math.min(iw, ih) / 145, .75f, 1.6f), bar = 53 * s;
            image("glow", f, f, iw, ih - bar);
            trophy(v.slots[0], f, f + 12 * s, iw, ih - bar - 12 * s);
            lamps(f, f, iw, 4);
            shelf(f, h - f - bar, iw, bar);
            single(v.slots[0], f + 6, h - f - bar + 9 * s, iw - 12, bar - 15 * s, s);
        } else {
            boolean big = size.equals("4x4");
            int cols = big ? 3 : 4, rows = big ? 2 : 1;
            float s = clamp(iw / 310, .78f, 1.5f), head = (big ? 37 : 24) * s, bar = (big ? 58 : 55) * s, rh = (ih - head) / rows, cw = iw / cols;
            rect(f, f, w - f, f + head, LIP);
            text(v.title, serif, (big ? 18 : 14) * s, CREAM, f + 12, w - f - 12, f + head / 2);
            for (int r = 0; r < rows; r++) {
                float y = f + head + r * rh;
                for (int i = 0; i < cols; i++) {
                    float x = f + i * cw;
                    image("glow", x, y, cw, rh - bar);
                    trophy(v.slots[r * cols + i], x, y + 6 * s, cw, rh - bar - 6 * s);
                }
                lamps(f, y, iw, 6);
                shelf(f, y + rh - bar, iw, bar);
                for (int i = 0; i < cols; i++) plate(v.slots[r * cols + i], f + i * cw + 3, y + rh - bar + 8 * s, cw - 6, bar - 13 * s, s, big);
            }
        }
        return b;
    }

    private void lamps(float x, float y, float w, int n) {
        for (int i = 0; i < n; i++) image("lamp", x + (i + .5f) * w / n - 16, y, 32, 23);
    }

    private void shelf(float x, float y, float w, float h) {
        rect(x, y, x + w, y + h, LIP);
        rect(x, y, x + w, y + 5, WOOD);
    }

    private void trophy(Trophies.Prize t, float x, float y, float w, float h) {
        float tw = Math.min(w * .94f, h * 320 / 352f), th = tw * 352 / 320f;
        image(t == null ? "ghost" : t.shape, x + (w - tw) / 2, y + h - th, tw, th);
    }

    /** Placa de um lugar da prateleira: categoria e vencedor, três linhas no máximo. */
    private void plate(Trophies.Prize t, float x, float y, float w, float h, float s, boolean big) {
        if (t == null) { empty(x, y, w, h, 10.5f * s); return; }
        round(x, y, x + w, y + h, 3, PLATE);
        float a = (big ? 11 : 10.5f) * s, b = (big ? 12.5f : 12) * s, in = w - 6;
        List<String> win = wrap(t.winner, bold, b, in, big ? 2 : 1), cat = wrap(t.name, regular, a, in, 3 - win.size());
        block(cat, a, win, b, x, x + w, y + h / 2);
    }

    private void single(Trophies.Prize t, float x, float y, float w, float h, float s) {
        if (t == null) { empty(x + w * .15f, y, w * .7f, h, 12 * s); return; }
        float a = 12 * s, b = 13.5f * s;
        List<String> cat = wrap(t.name, regular, a, w - 14, 1), win = wrap(t.winner, bold, b, w - 14, 1);
        float pw = Math.min(w, Math.max(width(cat.get(0), regular, a), width(win.get(0), bold, b)) + 14), px = x + (w - pw) / 2;
        round(px, y, px + pw, y + h, 3, PLATE);
        block(cat, a, win, b, px, px + pw, y + h / 2);
    }

    private void empty(float x, float y, float w, float h, float size) {
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(d);
        p.setColor(0x80F5F3EA);
        p.setPathEffect(new DashPathEffect(new float[] { 3 * d, 2.5f * d }, 0));
        g.drawRoundRect(new RectF((x + .5f) * d, (y + .5f) * d, (x + w - .5f) * d, (y + h - .5f) * d), 3 * d, 3 * d, p);
        p.setPathEffect(null);
        p.setStyle(Paint.Style.FILL);
        text("Escolher", regular, size, SNOW, x + 2, x + w - 2, y + h / 2);
    }

    private void block(List<String> cat, float a, List<String> win, float b, float l, float r, float mid) {
        float la = a * 1.12f, lb = b * 1.14f, y = mid - (cat.size() * la + win.size() * lb) / 2;
        for (String s : cat) { text(s, regular, a, INK, l, r, y + la / 2); y += la; }
        for (String s : win) { text(s, bold, b, INK, l, r, y + lb / 2); y += lb; }
    }

    /* ---- primitivas ---- */
    private static float clamp(float v, float lo, float hi) { return Math.max(lo, Math.min(hi, v)); }

    private void rect(float l, float t, float r, float b, int color) {
        p.setColor(color);
        g.drawRect(l * d, t * d, r * d, b * d, p);
    }

    private void round(float l, float t, float r, float b, float rad, int color) {
        p.setColor(color);
        g.drawRoundRect(new RectF(l * d, t * d, r * d, b * d), rad * d, rad * d, p);
    }

    private void image(String name, float x, float y, float w, float h) {
        int id = c.getResources().getIdentifier("t_" + name, "drawable", c.getPackageName());
        if (id == 0) id = R.drawable.t_cup;
        Bitmap b = BitmapFactory.decodeResource(c.getResources(), id);
        p.setColor(0xFFFFFFFF);
        if (b != null) g.drawBitmap(b, null, new RectF(x * d, y * d, (x + w) * d, (y + h) * d), p);
    }

    private float width(String s, Typeface f, float size) {
        p.setTypeface(f);
        p.setTextSize(size * d);
        return p.measureText(s) / d;
    }

    /** Uma linha centrada entre l e r, com o meio das minúsculas altas em mid. */
    private void text(String s, Typeface f, float size, int color, float l, float r, float mid) {
        s = cut(s, f, size, r - l);
        float w = width(s, f, size);
        p.setColor(color);
        g.drawText(s, ((l + r - w) / 2) * d, (mid + size * .345f) * d, p);
    }

    private String cut(String s, Typeface f, float size, float max) {
        if (width(s, f, size) <= max) return s;
        int n = s.length();
        while (n > 1 && width(s.substring(0, n).trim() + "…", f, size) > max) n--;
        return s.substring(0, n).trim() + "…";
    }

    private List<String> wrap(String s, Typeface f, float size, float max, int lines) {
        List<String> out = new ArrayList<>();
        String line = "";
        String[] words = s.trim().split("\\s+");
        for (int i = 0; i < words.length; i++) {
            String next = line.isEmpty() ? words[i] : line + " " + words[i];
            if (!line.isEmpty() && width(next, f, size) > max) {
                if (out.size() == lines - 1) {
                    StringBuilder rest = new StringBuilder(line);
                    for (int j = i; j < words.length; j++) rest.append(' ').append(words[j]);
                    line = rest.toString();
                    break;
                }
                out.add(line);
                line = words[i];
            } else line = next;
        }
        out.add(cut(line, f, size, max));
        return out;
    }
}
