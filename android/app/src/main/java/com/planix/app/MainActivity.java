package com.planix.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    // Permite recargar o abrir enlaces profundos a rutas estáticas de Next.js.
    getBridge().setWebViewClient(new DeepLinkWebViewClient(getBridge()));
  }
}
