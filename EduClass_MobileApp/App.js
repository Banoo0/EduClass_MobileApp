import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, View, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { ThemeProvider, useAppTheme } from './src/context/ThemeContext';
import { UnreadProvider } from './src/context/UnreadContext';
import RootNavigator from './src/navigation/RootNavigator';
function ThemedApp() {
  const { mode, colors } = useAppTheme();
  const base=mode==='light'?DefaultTheme:DarkTheme;
  const navTheme={...base,colors:{...base.colors,background:colors.bg,card:colors.card,border:colors.border,primary:colors.primary,text:colors.text,notification:colors.danger}};
  return <NavigationContainer theme={navTheme}><StatusBar style={mode==='light'?'dark':'light'}/><RootNavigator/></NavigationContainer>;
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    [Ionicons.getFontFamily()]: require('./assets/fonts/Ionicons.ttf'),
  });

  if (fontError) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <Text>Gagal memuat font ikon.</Text>
      </View>
    );
  }

  if (!fontsLoaded) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#141D2D'
      }}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <UnreadProvider>
            <ThemedApp />
          </UnreadProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

