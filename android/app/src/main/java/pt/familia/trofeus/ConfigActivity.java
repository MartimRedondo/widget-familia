package pt.familia.trofeus;

import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.os.Bundle;

/** Abre a app no separador Widget, já no widget que se acabou de pôr ou que se quer mudar. */
public class ConfigActivity extends MainActivity {
    @Override
    protected void onCreate(Bundle state) {
        int id = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0);
        // mesmo que se saia sem escolher, o widget fica no ecrã
        setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id));
        TrophyWidget.refresh(this);
        super.onCreate(state);
    }

    @Override
    String page() {
        return BuildConfig.PAGE_URL + "?widget=" + getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0);
    }
}
