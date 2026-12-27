# Flutter wrapper keep rules
-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.** { *; }
-keep class io.flutter.util.** { *; }
-keep class io.flutter.view.** { *; }
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }

# Keep flutter_stripe and Stripe Android SDK classes used via reflection/serialization
-keep class com.facebook.react.** { *; }
-keep class com.reactnativestripesdk.** { *; }
-keep class com.stripe.android.** { *; }
-dontwarn com.stripe.android.**
-dontwarn okhttp3.**
-dontwarn okio.**
-dontwarn javax.annotation.**
