// AppNavigator.js
import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { NavigationContainer } from '@react-navigation/native';
import LoginScreen from './src/Auth/LoginScreen';
import DashboardScreen from './src/Screen/DashboardScreen';
import RequestMaterialForm from './src/Screen/RequestMaterialForm';
import SiteReportForm from './src/Screen/SiteReportForm';
import MaterialsListScreen from './src/Screen/MaterialsListScreen';
import SiteExecutionReportScreen from './src/Screen/SiteExecutionReportScreen';
import WorkOrderForm from './src/Screen/WorkOrderForm';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Alert } from 'react-native';
import { clearToken, clearUser } from './src/utils/token';



const Stack = createStackNavigator();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#3B82F6',
          },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      >
        <Stack.Screen 
          name="Login" 
          component={LoginScreen}
          options={{ 
            title: 'Login',
            headerShown: false // Hide header for login screen
          }}
        />
        <Stack.Screen 
          name="Dashboard" 
          component={DashboardScreen}
          options={({ navigation }) => ({
            title: 'EPC Dashboard',
            headerRight: () => (
              <Icon 
                name="logout"
                size={24}
                color="#fff"
                style={{ marginRight: 15 }}
                onPress={() => {
          Alert.alert(
            "Confirm Logout",
            "Are you sure you want to logout?",
            [
              { text: "Cancel", style: "cancel" },
              { 
                text: "Logout", 
                style: "destructive",
                onPress: async () => {
                  try {
                    // Clear session properly
                    await clearToken();
                    await clearUser();

                    // Reset navigation so user can't go back
                    navigation.reset({
                      index: 0,
                      routes: [{ name: "Login" }],
                    });

                  } catch (e) {
                    console.log("Logout Error:", e);
                  }
                }
              }
            ]
          );
        }}

      />
    )
  })}


        />
        <Stack.Screen 
          name="RequestMaterial" 
          component={RequestMaterialForm}
          options={{ title: 'Request Material' }}
        />
        <Stack.Screen 
          name="SiteReport" 
          component={SiteReportForm}
          options={{ title: 'Site Report' }}
        />
        <Stack.Screen 
          name="MaterialsList" 
          component={MaterialsListScreen}
          options={{ title: 'Requested Material' }}
        />
        <Stack.Screen 
          name="SiteExecutionReportScreen" 
          component={SiteExecutionReportScreen}
          options={{ title: 'Site Execution report' }}
        />
                <Stack.Screen 
          name="WorkOrderForm" 
          component={WorkOrderForm}
          options={{ title: 'Update Work Order' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;