package pt.familia.trofeus;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Lê os eventos (dados públicos), guarda a última cópia e resolve o que cada widget mostra. */
final class Trophies {
    static final class Prize {
        String id, name, shape, winner;
        int order;
    }

    static final class Event {
        String id, name, state;
        int order;
        final List<Prize> won = new ArrayList<>();
    }

    /** O que um widget desenha: o nome do evento e os lugares, vazios (null) se ainda não foram escolhidos. */
    static final class View {
        String title = "Troféus";
        Prize[] slots;
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("w", Context.MODE_PRIVATE);
    }

    static void download(Context c) throws IOException, JSONException {
        HttpURLConnection h = (HttpURLConnection) new URL(BuildConfig.DB_URL + "/events.json").openConnection();
        h.setConnectTimeout(4000);
        h.setReadTimeout(4000);
        try (InputStream in = h.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            String s = out.toString("UTF-8");
            if (s.trim().equals("null")) s = "{}";
            new JSONObject(s); // não guarda uma resposta estragada
            prefs(c).edit().putString("events", s).commit();
        } finally {
            h.disconnect();
        }
    }

    static int slots(String size) {
        return size.equals("4x4") ? 6 : size.equals("4x2") ? 4 : 1;
    }

    private static List<Event> events(Context c) {
        List<Event> out = new ArrayList<>();
        try {
            JSONObject all = new JSONObject(prefs(c).getString("events", "{}"));
            for (Iterator<String> k = all.keys(); k.hasNext(); ) {
                Event e = new Event();
                e.id = k.next();
                JSONObject o = all.optJSONObject(e.id);
                if (o == null) continue;
                e.name = o.optString("name");
                e.state = o.optString("state");
                e.order = o.optInt("order");
                JSONObject cats = o.optJSONObject("cats");
                if (cats != null) {
                    for (Iterator<String> j = cats.keys(); j.hasNext(); ) {
                        String id = j.next();
                        JSONObject x = cats.optJSONObject(id);
                        if (x == null || !x.optString("status").equals("revealed")) continue;
                        Prize p = new Prize();
                        p.id = id;
                        p.name = x.optString("name");
                        p.shape = x.optString("shape", "cup");
                        p.order = x.optInt("order");
                        p.winner = winners(x.optJSONObject("winners"));
                        e.won.add(p);
                    }
                }
                e.won.sort((a, b) -> Integer.compare(a.order, b.order));
                if (!e.won.isEmpty()) out.add(e);
            }
        } catch (JSONException ignored) { }
        out.sort((a, b) -> Integer.compare(a.order, b.order));
        return out;
    }

    private static String winners(JSONObject ws) {
        StringBuilder s = new StringBuilder();
        if (ws != null) {
            for (Iterator<String> j = ws.keys(); j.hasNext(); ) {
                JSONObject x = ws.optJSONObject(j.next());
                if (x == null) continue;
                if (s.length() > 0) s.append(" e ");
                s.append(x.optString("name"));
            }
        }
        return s.toString();
    }

    /** As mesmas regras da página: evento escolhido, senão o ativo, senão o último. */
    static View view(Context c, int widgetId, String size) {
        View v = new View();
        v.slots = new Prize[slots(size)];
        List<Event> es = events(c);
        if (es.isEmpty()) return v;
        String chosen = "";
        JSONArray ids = null;
        try {
            JSONObject w = new JSONObject(prefs(c).getString("c" + widgetId, "{}"));
            chosen = w.optString("e");
            ids = w.optJSONArray("ids");
        } catch (JSONException ignored) { }
        Event e = null;
        for (Event x : es) if (x.id.equals(chosen)) e = x;
        boolean mine = e != null;
        if (e == null) for (Event x : es) if (x.state.equals("live")) e = x;
        if (e == null) e = es.get(es.size() - 1);
        v.title = e.name;
        if (mine && ids != null) {
            for (int i = 0; i < v.slots.length; i++) {
                for (Prize p : e.won) if (p.id.equals(ids.optString(i))) v.slots[i] = p;
            }
        }
        // num só troféu, sem escolha, fica o último prémio, que é o mais importante
        if (v.slots.length == 1 && v.slots[0] == null) v.slots[0] = e.won.get(e.won.size() - 1);
        return v;
    }
}
