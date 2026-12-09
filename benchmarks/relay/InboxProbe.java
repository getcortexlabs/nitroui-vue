package relay.benchmark;

import android.app.Activity;
import android.app.Application;
import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Bundle;
import android.os.Process;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
import android.widget.TextView;

/** Release-benchmark-only observer, identical in all three APKs. Requires hardware rendering and API 29+. */
public final class InboxProbe extends ContentProvider implements Application.ActivityLifecycleCallbacks {
    @Override public boolean onCreate() {
        ((Application) getContext().getApplicationContext()).registerActivityLifecycleCallbacks(this);
        return true;
    }
    @Override public void onActivityCreated(Activity activity, Bundle state) {
        final View decor = activity.getWindow().getDecorView();
        decor.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            private final Rect bounds = new Rect();
            private boolean committed;
            private boolean hasRow(View v) {
                if (v.getVisibility() != View.VISIBLE) return false;
                if (v instanceof TextView && "Saturday Hike".contentEquals(((TextView)v).getText())) {
                    return v.getGlobalVisibleRect(bounds) && bounds.height() > 0;
                }
                if (v instanceof ViewGroup) {
                    ViewGroup group = (ViewGroup)v;
                    for (int i = 0; i < group.getChildCount(); i++) if (hasRow(group.getChildAt(i))) return true;
                }
                return false;
            }
            @Override public boolean onPreDraw() {
                if (committed || !hasRow(decor)) return true;
                ViewTreeObserver observer = decor.getViewTreeObserver();
                // A splash/layout listener can still cancel this draw. Keep watching
                // until the renderer confirms a frame was submitted.
                observer.registerFrameCommitCallback(() -> {
                    if (committed) return;
                    committed = true;
                    if (observer.isAlive()) observer.removeOnPreDrawListener(this);
                    Log.i("RelayInboxFrame", "process_to_inbox_ms=" +
                        (SystemClock.elapsedRealtime() - Process.getStartElapsedRealtime()) +
                        " process_start_elapsed_ms=" + Process.getStartElapsedRealtime());
                });
                return true;
            }
        });
        activity.getApplication().unregisterActivityLifecycleCallbacks(this);
    }
    @Override public void onActivityStarted(Activity a) {}
    @Override public void onActivityResumed(Activity a) {}
    @Override public void onActivityPaused(Activity a) {}
    @Override public void onActivityStopped(Activity a) {}
    @Override public void onActivitySaveInstanceState(Activity a, Bundle b) {}
    @Override public void onActivityDestroyed(Activity a) {}
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) { return null; }
    @Override public String getType(Uri u) { return null; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
