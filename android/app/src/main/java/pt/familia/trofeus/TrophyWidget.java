package pt.familia.trofeus;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.widget.RemoteViews;

public class TrophyWidget extends AppWidgetProvider {
    private static final String REFRESH = "pt.familia.trofeus.REFRESH";

    static void refresh(Context c) {
        c.sendBroadcast(new Intent(c, TrophyWidget.class).setAction(REFRESH));
    }

    static int[] ids(Context c) {
        return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, TrophyWidget.class));
    }

    /** Largura e altura em dp, com o telemóvel ao alto. */
    static float[] room(Context c, int id) {
        Bundle o = AppWidgetManager.getInstance(c).getAppWidgetOptions(id);
        int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        return new float[] { w > 0 ? w : 320, h > 0 ? h : 170 };
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (REFRESH.equals(i.getAction())) update(c, ids(c), true); else super.onReceive(c, i);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        update(c, ids, true);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        update(c, new int[] { id }, false); // só mudou de tamanho
    }

    @Override
    public void onDeleted(Context c, int[] ids) {
        SharedPreferences.Editor e = Trophies.prefs(c).edit();
        for (int id : ids) e.remove("c" + id);
        e.apply();
    }

    private void update(Context context, int[] ids, boolean download) {
        if (ids.length == 0) return;
        Context c = context.getApplicationContext();
        PendingResult result = goAsync();
        new Thread(() -> {
            try {
                if (download) try { Trophies.download(c); } catch (Exception ignored) { } // sem rede fica a última cópia
                for (int id : ids) paint(c, id);
            } finally {
                result.finish();
            }
        }).start();
    }

    static void paint(Context c, int id) {
        float[] r = room(c, id);
        float d = Math.min(3, c.getResources().getDisplayMetrics().density), radius = 22;
        if (Build.VERSION.SDK_INT >= 31) {
            radius = c.getResources().getDimension(android.R.dimen.system_app_widget_background_radius) / c.getResources().getDisplayMetrics().density;
        }
        Trophies.View v = Trophies.view(c, id, Art.size(r[0], r[1]));
        RemoteViews rv = new RemoteViews(c.getPackageName(), R.layout.widget);
        rv.setImageViewBitmap(R.id.art, new Art(c, d).draw(r[0], r[1], radius, v));
        StringBuilder say = new StringBuilder(v.title);
        for (Trophies.Prize p : v.slots) if (p != null) say.append(". ").append(p.name).append(": ").append(p.winner);
        rv.setContentDescription(R.id.art, say.toString());
        rv.setOnClickPendingIntent(R.id.art, PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        AppWidgetManager.getInstance(c).updateAppWidget(id, rv);
    }
}
