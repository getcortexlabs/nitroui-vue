import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { registerApp } from 'nitro-ui-renderer'
import { Inbox } from './generated/Inbox'
import { Thread } from './generated/Thread'
import type { Routes } from './generated/data'
const Stack = createStackNavigator<Routes>()
function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Inbox" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Inbox" component={Inbox} />
        <Stack.Screen name="Contacts" component={Inbox} />
        <Stack.Screen name="Chat" component={Thread} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
registerApp(App)
