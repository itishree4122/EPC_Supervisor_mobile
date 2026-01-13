import AsyncStorage from '@react-native-async-storage/async-storage';

/* -------------------------------------------------------
   TOKEN STORAGE
------------------------------------------------------- */

// Save tokens
export const saveToken = async (token) => {
  try {
    await AsyncStorage.setItem('access_token', token.access);
    await AsyncStorage.setItem('refresh_token', token.refresh);
  } catch (error) {
    console.log('Error saving token:', error);
  }
};

// Get access token
export const getAccessToken = async () => {
  try {
    return await AsyncStorage.getItem('access_token');
  } catch (error) {
    console.log('Error getting token:', error);
    return null;
  }
};

// Clear tokens
export const clearToken = async () => {
  try {
    await AsyncStorage.removeItem('access_token');
    await AsyncStorage.removeItem('refresh_token');
  } catch (error) {
    console.log('Error clearing token:', error);
  }
};


/* -------------------------------------------------------
   USER STORAGE (ADD THIS PART)
------------------------------------------------------- */

// Save user data
export const saveUser = async (user) => {
  try {
    await AsyncStorage.setItem('user_data', JSON.stringify(user));
  } catch (error) {
    console.log('Error saving user:', error);
  }
};

// Get user data
export const getUser = async () => {
  try {
    const json = await AsyncStorage.getItem('user_data');
    return json ? JSON.parse(json) : null;
  } catch (error) {
    console.log('Error getting user:', error);
    return null;
  }
};

// Clear user data
export const clearUser = async () => {
  try {
    await AsyncStorage.removeItem('user_data');
  } catch (error) {
    console.log('Error clearing user:', error);
  }
};
