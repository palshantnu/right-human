/**
 * Razorpay Standard Checkout in a WebView, so the app runs in Expo Go without a native module.
 * Uses only the public key (gateway_key from the buy-now API). No secret key ever ships in the app.
 */
import { Linking, Modal, SafeAreaView, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from '../theme';
import { H3, IconButton } from './ui';

export type RazorpayOptions = {
  key: string;
  amount: number; // rupees
  description: string;
  prefill?: { name?: string | null; email?: string | null; contact?: string | null };
};
export type RazorpayResult = { razorpay_payment_id: string; razorpay_order_id?: string; razorpay_signature?: string };

export function RazorpaySheet({ visible, options, onSuccess, onFailure, onClose }: {
  visible: boolean;
  options: RazorpayOptions | null;
  onSuccess: (r: RazorpayResult) => void;
  onFailure: (message: string) => void;
  onClose: () => void;
}) {
  if (!options) return null;
  const opts = {
    key: options.key,
    amount: Math.round(options.amount * 100),
    currency: 'INR',
    name: 'Right Human',
    description: options.description,
    prefill: { name: options.prefill?.name ?? '', email: options.prefill?.email ?? '', contact: options.prefill?.contact ?? '' },
    theme: { color: colors.primary },
  };
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<script src="https://checkout.razorpay.com/v1/checkout.js"></script></head><body style="background:#fff">
<script>
  function send(m){window.ReactNativeWebView.postMessage(JSON.stringify(m))}
  var o=${JSON.stringify(opts)};
  o.handler=function(r){send({type:'success',data:r})};
  o.modal={ondismiss:function(){send({type:'dismiss'})},escape:false};
  try{var rzp=new Razorpay(o);rzp.on('payment.failed',function(e){send({type:'failed',message:(e&&e.error&&e.error.description)||'Payment failed'})});rzp.open();}
  catch(e){send({type:'failed',message:'Could not open payment window'})}
</script></body></html>`;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
        <View style={styles.bar}>
          <H3>Secure payment</H3>
          <IconButton icon="close" label="Close payment" onPress={onClose} />
        </View>
        <WebView
          originWhitelist={['*']}
          source={{ html, baseUrl: 'https://righthuman.in' }}
          javaScriptEnabled
          domStorageEnabled
          setSupportMultipleWindows={false}
          onMessage={(e) => {
            try {
              const m = JSON.parse(e.nativeEvent.data);
              if (m.type === 'success') onSuccess(m.data);
              else if (m.type === 'failed') onFailure(m.message);
              else onClose();
            } catch {
              onFailure('Payment failed');
            }
          }}
          onShouldStartLoadWithRequest={(req) => {
            // UPI apps (upi://, intent://, tez://, phonepe://, paytmmp://) open outside the WebView
            if (!/^(https?|about|data|blob):/.test(req.url)) {
              Linking.openURL(req.url).catch(() => onFailure('UPI app not found. Choose another payment method.'));
              return false;
            }
            return true;
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
