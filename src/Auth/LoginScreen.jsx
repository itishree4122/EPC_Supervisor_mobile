// src/Screen/LoginScreen.js
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
  Dimensions,
  StatusBar,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loginUser } from '../api/auth';

const { width, height } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
  // All hooks declared at the top - in the same order every render
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isFocused, setIsFocused] = useState({
    phone: false,
    password: false,
  });

  // Animation hooks - ALWAYS declared in the same order
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(30)).current;

  // useEffect hook - ALWAYS declared in the same order
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideUpAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      })
    ]).start();
  }, [fadeAnim, slideUpAnim]);

  // Helper functions (not hooks) - declared after hooks
  const formatPhoneNumber = (text) => {
    const cleaned = text.replace(/[^\d]/g, '');
    if (cleaned.length <= 10) {
      setPhoneNumber(cleaned);
    }
  };

  const validatePhoneNumber = (number) => {
    const digits = number.replace(/\D/g, '');
    return /^[0-9]{10}$/.test(digits);
  };

  const togglePasswordVisibility = () => {
    setIsPasswordVisible(!isPasswordVisible);
  };

  const handleFocus = (field) => {
    setIsFocused(prev => ({ ...prev, [field]: true }));
  };

  const handleBlur = (field) => {
    setIsFocused(prev => ({ ...prev, [field]: false }));
  };

  const handleForgotPassword = () => {
    if (!validatePhoneNumber(phoneNumber)) {
      Alert.alert(
        'Phone Number Required',
        'Please enter your 10-digit phone number first to reset password.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Reset Password',
      `An OTP will be sent to ${phoneNumber} to reset your password.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send OTP',
          style: 'default',
          onPress: () => {
            Alert.alert('OTP Sent', `A 6-digit OTP has been sent to ${phoneNumber}.`);
          },
        },
      ]
    );
  };

  const handleLogin = async () => {
    if (!phoneNumber.trim()) {
      Alert.alert('Required Field', 'Please enter your phone number');
      return;
    }

    if (!password.trim()) {
      Alert.alert('Required Field', 'Please enter your password');
      return;
    }

    if (!validatePhoneNumber(phoneNumber)) {
      Alert.alert('Invalid Phone Number', 'Please enter a valid 10-digit phone number');
      return;
    }

    setIsLoading(true);

    try {
      const phoneDigits = phoneNumber.replace(/\D/g, '');
      const data = await loginUser(phoneDigits, password);
      console.log("✅ LOGIN SUCCESS RESPONSE:", data);
      navigation.replace('Dashboard');
    } catch (err) {
      console.log("❌ LOGIN ERROR RAW:", err);
      
      let errorMessage = 'Unable to connect to server. Check your API URL or network.';
      if (err.response) {
        console.log("❌ SERVER RESPONSE ERROR:", err.response.data);
        errorMessage = JSON.stringify(err.response.data, null, 2);
      } else if (err.request) {
        errorMessage = 'No response received from server.';
      }
      
      Alert.alert('Login Failed', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Render helper function - not a hook
  const getPasswordStrength = () => {
    if (password.length === 0) return { text: 'Enter password', level: 0 };
    if (password.length < 6) return { text: 'Weak', level: 1 };
    if (password.length < 8) return { text: 'Medium', level: 2 };
    return { text: 'Strong', level: 3 };
  };

  const passwordStrength = getPasswordStrength();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#1e3a8a" />
      
      {/* Background with gradient overlay */}
      <View style={styles.background}>
        <LinearGradient
          colors={['rgba(30, 58, 138, 0.95)', 'rgba(37, 99, 235, 0.9)']}
          style={styles.gradientOverlay}
        >
          {/* Background Pattern */}
          <View style={styles.patternContainer}>
            <View style={styles.patternCircle1} />
            <View style={styles.patternCircle2} />
            <View style={styles.patternCircle3} />
          </View>
        </LinearGradient>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <Animated.View 
            style={[
              styles.content,
              { 
                opacity: fadeAnim,
                transform: [{ translateY: slideUpAnim }]
              }
            ]}
          >
            {/* Logo Section */}
            <View style={styles.logoContainer}>
              <View style={styles.logoWrapper}>
                <LinearGradient
                  colors={['#ffffff', '#e0f2fe']}
                  style={styles.logoGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Icon name="hard-hat" size={48} color="#1e40af" />
                </LinearGradient>
                <View style={styles.logoBadge}>
                  <Text style={styles.logoBadgeText}>PRO</Text>
                </View>
              </View>
              
              <Text style={styles.title}>ConstructPRO</Text>
              <Text style={styles.subtitle}>Smart Construction Management</Text>
              
              {/* Welcome Text */}
              <Text style={styles.welcomeText}>
                Welcome back! Sign in to continue
              </Text>
            </View>

            {/* Form Section */}
            <View style={styles.formContainer}>
              <View style={styles.formHeader}>
                <Text style={styles.formTitle}>Sign In</Text>
                <Text style={styles.formSubtitle}>Enter your credentials to access your dashboard</Text>
              </View>

              {/* Phone Input */}
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Mobile Number</Text>
                <View style={[
                  styles.inputContainer,
                  isFocused.phone && styles.inputContainerFocused,
                  phoneNumber.length === 10 && styles.inputContainerValid
                ]}>
                  <View style={styles.countryCodeContainer}>
                    <Text style={styles.countryCode}>🇮🇳 +91</Text>
                  </View>
                  <View style={styles.inputInner}>
                    <TextInput
                      style={styles.input}
                      placeholder="10-digit mobile number"
                      placeholderTextColor="#9ca3af"
                      value={phoneNumber}
                      onChangeText={formatPhoneNumber}
                      keyboardType="phone-pad"
                      autoCapitalize="none"
                      maxLength={10}
                      editable={!isLoading}
                      onFocus={() => handleFocus('phone')}
                      onBlur={() => handleBlur('phone')}
                    />
                    {phoneNumber.length > 0 && (
                      <TouchableOpacity 
                        onPress={() => setPhoneNumber('')}
                        style={styles.clearButton}
                      >
                        <Icon name="close-circle" size={20} color="#9ca3af" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                <View style={styles.phoneHelper}>
                  <Text style={styles.phoneHelperText}>
                    {phoneNumber.length}/10 digits
                  </Text>
                  {phoneNumber.length === 10 && (
                    <View style={styles.validIndicator}>
                      <Icon name="check-circle" size={14} color="#10b981" />
                      <Text style={styles.validText}>Valid number</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Password Input */}
              <View style={styles.inputWrapper}>
                <View style={styles.passwordLabelRow}>
                  <Text style={styles.inputLabel}>Password</Text>
                  <TouchableOpacity 
                    style={styles.forgotPasswordButton}
                    onPress={handleForgotPassword}
                    disabled={isLoading}
                  >
                    <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                  </TouchableOpacity>
                </View>
                <View style={[
                  styles.inputContainer,
                  isFocused.password && styles.inputContainerFocused
                ]}>
                  <Icon name="lock-outline" size={22} color="#6b7280" style={styles.inputIcon} />
                  <View style={styles.inputInner}>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter your password"
                      placeholderTextColor="#9ca3af"
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!isPasswordVisible}
                      autoCapitalize="none"
                      editable={!isLoading}
                      onFocus={() => handleFocus('password')}
                      onBlur={() => handleBlur('password')}
                    />
                    <TouchableOpacity 
                      onPress={togglePasswordVisibility}
                      style={styles.visibilityButton}
                    >
                      <Icon 
                        name={isPasswordVisible ? "eye-off-outline" : "eye-outline"} 
                        size={22} 
                        color="#6b7280" 
                      />
                    </TouchableOpacity>
                  </View>
                </View>
                {password.length > 0 && (
                  <View style={styles.passwordStrengthContainer}>
                    <View style={styles.strengthBars}>
                      <View style={[
                        styles.strengthBar,
                        passwordStrength.level >= 1 && styles.strengthBarFilled,
                        passwordStrength.level >= 2 && styles.strengthBarMedium,
                        passwordStrength.level === 3 && styles.strengthBarStrong
                      ]} />
                      <View style={[
                        styles.strengthBar,
                        passwordStrength.level >= 2 && styles.strengthBarFilled,
                        passwordStrength.level >= 2 && styles.strengthBarMedium,
                        passwordStrength.level === 3 && styles.strengthBarStrong
                      ]} />
                      <View style={[
                        styles.strengthBar,
                        passwordStrength.level >= 3 && styles.strengthBarFilled,
                        passwordStrength.level === 3 && styles.strengthBarStrong
                      ]} />
                    </View>
                    <Text style={styles.strengthText}>
                      {passwordStrength.text}
                    </Text>
                  </View>
                )}
              </View>

              {/* Remember Me Checkbox */}
              <TouchableOpacity 
                style={styles.rememberContainer}
                disabled={isLoading}
              >
                <View style={styles.checkbox}>
                  <Icon name="check" size={16} color="#ffffff" />
                </View>
                <Text style={styles.rememberText}>Remember me on this device</Text>
              </TouchableOpacity>

              {/* Login Button */}
              <TouchableOpacity
                style={[
                  styles.loginButton,
                  (phoneNumber.length !== 10 || !password || isLoading) && styles.loginButtonDisabled
                ]}
                onPress={handleLogin}
                disabled={phoneNumber.length !== 10 || !password || isLoading}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={['#2563eb', '#1e40af']}
                  style={styles.loginButtonGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  {isLoading ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="small" color="#ffffff" />
                      <Text style={styles.loginButtonText}>Authenticating...</Text>
                    </View>
                  ) : (
                    <View style={styles.buttonContent}>
                      <Text style={styles.loginButtonText}>Sign In to Dashboard</Text>
                      <Icon name="arrow-right" size={22} color="#ffffff" />
                    </View>
                  )}
                </LinearGradient>
              </TouchableOpacity>

             

              {/* Security Info */}
              <View style={styles.securityContainer}>
                <Icon name="shield-check-outline" size={16} color="#10b981" />
                <Text style={styles.securityText}>
                  Your data is protected with enterprise-grade security
                </Text>
              </View>
            </View>

            {/* New User Section
            <View style={styles.newUserContainer}>
              <Text style={styles.newUserText}>New to ConstructPRO?</Text>
              <TouchableOpacity disabled={isLoading}>
                <Text style={styles.registerText}>Request Access →</Text>
              </TouchableOpacity>
            </View> */}

            {/* Footer */}
            <View style={styles.footer}>
              <View style={styles.footerContent}>
                <Text style={styles.footerText}>
                  © 2024 ConstructPRO v2.1 • Smart Construction Solutions
                </Text>
                <View style={styles.footerLinks}>
                  <TouchableOpacity 
                    style={styles.footerLink}
                    onPress={() => Alert.alert('Help & Support', 'Contact support@constructpro.com')}
                    disabled={isLoading}
                  >
                    <Icon name="help-circle-outline" size={16} color="#93c5fd" />
                    <Text style={styles.footerLinkText}> Help Center</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.footerLink}
                    disabled={isLoading}
                  >
                    <Icon name="lock-outline" size={16} color="#93c5fd" />
                    <Text style={styles.footerLinkText}> Privacy</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.footerLink}
                    disabled={isLoading}
                  >
                    <Icon name="file-document-outline" size={16} color="#93c5fd" />
                    <Text style={styles.footerLinkText}> Terms</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1e3a8a',
  },
  background: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#1e3a8a',
  },
  gradientOverlay: {
    flex: 1,
  },
  patternContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  patternCircle1: {
    position: 'absolute',
    top: '10%',
    left: '10%',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  patternCircle2: {
    position: 'absolute',
    bottom: '20%',
    right: '10%',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  patternCircle3: {
    position: 'absolute',
    top: '40%',
    right: '20%',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
  },
  content: {
    flex: 1,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 10,
  },
  logoWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  logoGradient: {
    width: 80,
    height: 80,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  logoBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#3b82f6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  logoBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#dbeafe',
    letterSpacing: 0.5,
    textAlign: 'center',
    marginBottom: 16,
  },
  welcomeText: {
    fontSize: 16,
    fontWeight: '400',
    color: '#93c5fd',
    textAlign: 'center',
  },
  formContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 12,
    marginBottom: 24,
  },
  formHeader: {
    marginBottom: 24,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  formSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
  },
  inputWrapper: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  forgotPasswordButton: {
    padding: 4,
  },
  forgotPasswordText: {
    fontSize: 13,
    color: '#3b82f6',
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#d1d5db',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  inputContainerFocused: {
    borderColor: '#3b82f6',
    backgroundColor: '#f8fafc',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  inputContainerValid: {
    borderColor: '#3b82f6',
  },
  countryCodeContainer: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    height: 52,
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#e5e7eb',
  },
  countryCode: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4b5563',
  },
  inputIcon: {
    marginLeft: 16,
  },
  inputInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1f2937',
    fontWeight: '500',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  clearButton: {
    padding: 8,
    marginRight: 8,
  },
  visibilityButton: {
    padding: 8,
    marginRight: 8,
  },
  phoneHelper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  phoneHelperText: {
    fontSize: 12,
    color: '#6b7280',
  },
  validIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  validText: {
    fontSize: 12,
    color: '#10b981',
    fontWeight: '600',
    marginLeft: 4,
  },
  passwordStrengthContainer: {
    marginTop: 8,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 6,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
  },
  strengthBarFilled: {
    backgroundColor: '#ef4444',
  },
  strengthBarMedium: {
    backgroundColor: '#f59e0b',
  },
  strengthBarStrong: {
    backgroundColor: '#10b981',
  },
  strengthText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
    textAlign: 'right',
  },
  rememberContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  rememberText: {
    fontSize: 14,
    color: '#4b5563',
    fontWeight: '500',
  },
  loginButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
  },
  loginButtonDisabled: {
    opacity: 0.6,
  },
  loginButtonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 24,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#e5e7eb',
  },
  dividerText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
    marginHorizontal: 16,
  },
  alternativeContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  alternativeText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  alternativeButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  alternativeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#f3f4f6',
    borderRadius: 10,
  },
  alternativeButtonText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '600',
  },
  securityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1fae5',
  },
  securityText: {
    fontSize: 13,
    color: '#065f46',
    fontWeight: '500',
    marginLeft: 8,
    textAlign: 'center',
  },
  newUserContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  newUserText: {
    fontSize: 14,
    color: '#93c5fd',
  },
  registerText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  footer: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(147, 197, 253, 0.2)',
  },
  footerContent: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#93c5fd',
    textAlign: 'center',
    marginBottom: 12,
  },
  footerLinks: {
    flexDirection: 'row',
    gap: 20,
  },
  footerLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerLinkText: {
    fontSize: 12,
    color: '#93c5fd',
    fontWeight: '500',
  },
});

export default LoginScreen;