import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Image,
} from 'react-native';
import { dashboardStyles } from '../styles/dashboardStyles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { getProjectWiseProcurement } from '../api/getProjectWiseProcurement';
import { getSiteExecution } from '../api/siteExecutionApi';
import { getWorkOrders } from '../api/workOrderApi';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';

const { height, width } = Dimensions.get('window');

const DashboardScreen = () => {
  const navigation = useNavigation();
  const [recentMaterials, setRecentMaterials] = useState([]);
  const [recentSiteReports, setRecentSiteReports] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(true);
  const [loadingSiteReports, setLoadingSiteReports] = useState(true);
  const [loadingWorkOrders, setLoadingWorkOrders] = useState(true);
  const [errorMaterials, setErrorMaterials] = useState(null);
  const [errorSiteReports, setErrorSiteReports] = useState(null);
  const [errorWorkOrders, setErrorWorkOrders] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [imagePreviewVisible, setImagePreviewVisible] = useState(false);
const [previewImageUrl, setPreviewImageUrl] = useState(null);

  
  // Modal state
  const [workOrdersModalVisible, setWorkOrdersModalVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(height)).current;

  // Fetch recent materials function
  const fetchRecentMaterials = async () => {
    try {
      setLoadingMaterials(true);
      setErrorMaterials(null);
      const response = await getProjectWiseProcurement();
      
      if (response && Array.isArray(response)) {
        // Flatten and process the data
        const allMaterials = response.flatMap(project => 
          project.procurements.map(procurement => ({
            ...procurement,
            project_id: project.project_id,
            // Ensure we have a sortable date field
            sortDate: procurement.request_date || procurement.created_at || procurement.updated_at
          }))
        );
        
        // Sort by date descending (most recent first) with better error handling
        const sortedMaterials = allMaterials.sort((a, b) => {
          try {
            const dateA = a.sortDate ? new Date(a.sortDate) : new Date(0);
            const dateB = b.sortDate ? new Date(b.sortDate) : new Date(0);
            
            // Handle invalid dates
            if (isNaN(dateA.getTime())) return 1;
            if (isNaN(dateB.getTime())) return -1;
            
            return dateB.getTime() - dateA.getTime();
          } catch (error) {
            console.error('Error sorting dates:', error);
            return 0;
          }
        });
        
        // Take only the 4 most recent materials
        const mostRecent = sortedMaterials.slice(0, 4);
        setRecentMaterials(mostRecent);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      setErrorMaterials(err.message || 'Failed to fetch materials');
      console.error('Error fetching materials:', err);
      // Fallback to empty array
      setRecentMaterials([]);
    } finally {
      setLoadingMaterials(false);
    }
  };

  // Fetch recent site reports function
  const fetchRecentSiteReports = async () => {
    try {
      setLoadingSiteReports(true);
      setErrorSiteReports(null);
      const response = await getSiteExecution();
      
      if (response && Array.isArray(response)) {
        // Sort by created_at descending (most recent first) with better error handling
        const sortedReports = response.sort((a, b) => {
          try {
            const dateA = a.created_at ? new Date(a.created_at) : new Date(0);
            const dateB = b.created_at ? new Date(b.created_at) : new Date(0);
            
            // Handle invalid dates
            if (isNaN(dateA.getTime())) return 1;
            if (isNaN(dateB.getTime())) return -1;
            
            return dateB.getTime() - dateA.getTime();
          } catch (error) {
            console.error('Error sorting site report dates:', error);
            return 0;
          }
        });
        
        // Take only the 4 most recent reports
        const mostRecent = sortedReports.slice(0, 4);
        setRecentSiteReports(mostRecent);
      } else {
        throw new Error('Invalid response format for site reports');
      }
    } catch (err) {
      setErrorSiteReports(err.message || 'Failed to fetch site reports');
      console.error('Error fetching site reports:', err);
      // Fallback to empty array
      setRecentSiteReports([]);
    } finally {
      setLoadingSiteReports(false);
    }
  };

  // Fetch work orders function
  const fetchWorkOrders = async () => {
    try {
      setLoadingWorkOrders(true);
      setErrorWorkOrders(null);
      const response = await getWorkOrders();
      
      if (response && Array.isArray(response)) {
        // Sort by created_at descending (most recent first)
        const sortedWorkOrders = response.sort((a, b) => {
          try {
            const dateA = a.created_at || a.updated_at;
            const dateB = b.created_at || b.updated_at;
            
            const dateObjA = dateA ? new Date(dateA) : new Date(0);
            const dateObjB = dateB ? new Date(dateB) : new Date(0);
            
            // Handle invalid dates
            if (isNaN(dateObjA.getTime())) return 1;
            if (isNaN(dateObjB.getTime())) return -1;
            
            return dateObjB.getTime() - dateObjA.getTime();
          } catch (error) {
            console.error('Error sorting work order dates:', error);
            return 0;
          }
        });
        
        setWorkOrders(sortedWorkOrders);
      } else {
        throw new Error('Invalid response format for work orders');
      }
    } catch (err) {
      setErrorWorkOrders(err.message || 'Failed to fetch work orders');
      console.error('Error fetching work orders:', err);
      // Fallback to empty array
      setWorkOrders([]);
    } finally {
      setLoadingWorkOrders(false);
    }
  };

  // Initial data fetch
  useEffect(() => {
    fetchRecentMaterials();
    fetchRecentSiteReports();
    fetchWorkOrders();
  }, []);

  useFocusEffect(
  useCallback(() => {
    fetchWorkOrders();
  }, [])
);

  // Handle pull-to-refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Re-fetch all data sources
      await Promise.all([
        fetchRecentMaterials(),
        fetchRecentSiteReports(),
        fetchWorkOrders()
      ]);
    } catch (error) {
      console.error('Error refreshing data:', error);
      Alert.alert('Refresh Failed', 'Unable to refresh data. Please try again.');
    } finally {
      setRefreshing(false);
    }
  };

  // Module data
  const modules = [
    {
      id: 1,
      title: 'Request Material',
      description: 'Submit new material requests for your site',
      icon: '📦',
      bgColor: '#DBEAFE',
      onPress: () => navigation.navigate('RequestMaterial'),
    },
    {
      id: 2,
      title: 'Site Report',
      description: 'Create and submit site reports',
      icon: '📋',
      bgColor: '#D1FAE5',
      onPress: () => navigation.navigate('SiteReport'),
    },
    {
      id: 4,
      title: 'Materials List',
      description: 'View all requested materials',
      icon: '📝',
      bgColor: '#F3E8FF',
      onPress: () => navigation.navigate('MaterialsList'),
    },
    {
      id: 5,
      title: 'Site Reports List',
      description: 'View all site reports',
      icon: '📊',
      bgColor: '#FCE7F3',
      onPress: () => navigation.navigate('SiteExecutionReportScreen'),
    },
  ];

  // Modal functions
  const openWorkOrdersModal = () => {
    fetchWorkOrders();
    setWorkOrdersModalVisible(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeWorkOrdersModal = () => {
    Animated.timing(slideAnim, {
      toValue: height,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setWorkOrdersModalVisible(false);
    });
  };

  // Handle work order press
  const handleWorkOrderPress = (item) => {
    if (item.status === 'Assigned') {
      // Navigate to the form for assigned work orders
      navigation.navigate('WorkOrderForm', { workOrder: item });
      closeWorkOrdersModal();
    } else {
      // For non-assigned work orders, just log or show a message
      console.log('Work order pressed:', item.id);
      Alert.alert(
        'Work Order',
        `Status: ${item.status}\nOnly "Assigned" work orders can be updated.`
      );
    }
  };

  // Get status badge style for materials and site reports
  const getStatusStyle = (status) => {
    if (!status) return dashboardStyles.statusBadgePending;
    
    const statusLower = status.toLowerCase();
    
    switch (statusLower) {
      case 'pending':
      case 'draft':
        return dashboardStyles.statusBadgePending;
      case 'approved':
      case 'in progress':
      case 'active':
        return dashboardStyles.statusBadgeInProgress;
      case 'completed':
      case 'closed':
        return dashboardStyles.statusBadgeCompleted;
      case 'rejected':
      case 'cancelled':
        return dashboardStyles.statusBadgeRejected;
      case 'on hold':
        return dashboardStyles.statusBadgeOnHold;
      default:
        return dashboardStyles.statusBadgePending;
    }
  };

  // Get status badge style for work orders
  const getWorkOrderStatusStyle = (status) => {
    if (!status) return modalStyles.statusPending;
    
    const statusLower = status.toLowerCase();
    
    switch (statusLower) {
      case 'pending':
      case 'draft':
        return modalStyles.statusPending;
      case 'assigned':
        return modalStyles.statusAssigned;
      case 'in progress':
      case 'active':
        return modalStyles.statusInProgress;
      case 'completed':
      case 'closed':
        return modalStyles.statusCompleted;
      case 'rejected':
      case 'cancelled':
        return modalStyles.statusRejected;
      case 'on hold':
        return modalStyles.statusOnHold;
      default:
        return modalStyles.statusPending;
    }
  };

  // Get priority style
  const getPriorityStyle = (priority) => {
    if (!priority) return modalStyles.priorityMedium;
    
    const priorityLower = priority.toLowerCase();
    
    switch (priorityLower) {
      case 'high':
        return modalStyles.priorityHigh;
      case 'medium':
        return modalStyles.priorityMedium;
      case 'low':
        return modalStyles.priorityLow;
      default:
        return modalStyles.priorityMedium;
    }
  };

  // Format date to display in a readable format
  const formatDisplayDate = (dateString) => {
    if (!dateString) return 'Not set';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid date';
      
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      // Check if it's today
      if (date.toDateString() === today.toDateString()) {
        return 'Today';
      }
      
      // Check if it's yesterday
      if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
      }
      
      // Otherwise return formatted date
      return date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid date';
    }
  };

  // Format currency
  const formatCurrency = (amount) => {
    if (!amount) return '₹0';
    return `₹${parseFloat(amount).toLocaleString('en-IN')}`;
  };

  // Format time for display
  const formatDisplayTime = (dateString) => {
    if (!dateString) return '';
    
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      
      return date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (error) {
      console.error('Error formatting time:', error);
      return '';
    }
  };

  // Truncate text to a certain length
  const truncateText = (text, maxLength = 50) => {
    if (!text || text === 'None' || text === '[]' || text === '/media/%5B%5D') return 'Not specified';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  // Render a single material item
  const renderMaterialItem = (item) => (
    <View key={item.id} style={dashboardStyles.listItem}>
      <View style={{ flex: 1 }}>
        <Text style={dashboardStyles.listItemTitle}>
          {item.procurement_id}-{item.material_name || 'Unnamed Material'}
        </Text>
        <Text style={dashboardStyles.listItemSubtitle}>
          Quantity: {item.quantity_requested || 0}
        </Text>
        
        <Text style={dashboardStyles.dateText}>
          {formatDisplayDate(item.request_date || item.created_at)}
          {item.request_date || item.created_at ? ` at ${formatDisplayTime(item.request_date || item.created_at)}` : ''}
        </Text>
        
        {/* Payment Status Indicator Row */}
        <View style={dashboardStyles.paymentStatusRow}>
          <View style={dashboardStyles.paymentIndicatorContainer}>
            <View style={[
              dashboardStyles.paymentIndicator,
              item.payment_status === 'Completed' ? dashboardStyles.paymentIndicatorCompleted :
              dashboardStyles.paymentIndicatorPending
            ]}>
              <Icon 
                name={item.payment_status === 'Completed' ? 'check-circle' : 'schedule'} 
                size={14} 
                color={item.payment_status === 'Completed' ? '#10B981' : '#EF4444'}
              />
            </View>
            <Text style={[
              dashboardStyles.paymentStatusLabel,
              item.payment_status === 'Completed' ? dashboardStyles.paymentLabelCompleted :
              dashboardStyles.paymentLabelPending
            ]}>
              Payment: {item.payment_status || 'Pending'}
            </Text>
          </View>
          
          {/* Price if available */}
          {item.total_price && (
            <Text style={dashboardStyles.priceText}>
              ₹{parseFloat(item.total_price).toLocaleString('en-IN')}
            </Text>
          )}
        </View>
      </View>
      <View style={[dashboardStyles.statusBadge, getStatusStyle(item.approval_status)]}>
        <Text style={dashboardStyles.statusText}>
          {item.approval_status || 'Pending'}
        </Text>
      </View>
    </View>
  );

  // Render a single site report item
  const renderReportItem = (item) => (
    <View key={item.id || item.site_id} style={dashboardStyles.listItem}>
      <View style={{ flex: 1 }}>
        <Text style={dashboardStyles.listItemTitle}>
          {item.daily_progress_report_id || 'DPR Report'}
        </Text>
        <Text style={dashboardStyles.listItemSubtitle}>
          Work: {truncateText(item.work_completed || 'No work description', 30)}
        </Text>
        
        {/* Progress Percentage Bar */}
        <View style={dashboardStyles.progressContainer}>
          <View style={dashboardStyles.progressBarBackground}>
            <View 
              style={[
                dashboardStyles.progressBarFill, 
                { width: `${item.progress_percent || 0}%` }
              ]} 
            />
          </View>
          <Text style={dashboardStyles.progressText}>
            {item.progress_percent || 0}%
          </Text>
        </View>
        
        <Text style={dashboardStyles.dateText}>
          {formatDisplayDate(item.created_at)} at {formatDisplayTime(item.created_at)}
        </Text>
      </View>
      <View style={[dashboardStyles.statusBadge, getStatusStyle(item.site_execution_status)]}>
        <Text style={dashboardStyles.statusText}>
          {item.site_execution_status || 'Pending'}
        </Text>
      </View>
    </View>
  );

  // Render a single work order item for modal - UPDATED WITH API FIELDS
  const renderWorkOrderItem = ({ item }) => (
    <TouchableOpacity
      style={modalStyles.workOrderItem}
      onPress={() => handleWorkOrderPress(item)}
      activeOpacity={0.7}
    >
      <View style={{ flex: 1 }}>
        {/* Header with Work Order ID and Status */}
        <View style={modalStyles.workOrderHeader}>
          <Text style={modalStyles.workOrderTitle}>
            {item.work_order_id || `WO-${item.id}`}
          </Text>
          <View style={[modalStyles.statusBadge, getWorkOrderStatusStyle(item.status)]}>
            <Text style={modalStyles.statusText}>
              {item.status || 'Pending'}
            </Text>
          </View>
        </View>
        
        {/* Asset */}
        {item.asset && (
          <View style={modalStyles.infoRow}>
            <Icon name="build" size={16} color="#6B7280" style={modalStyles.rowIcon} />
            <Text style={modalStyles.infoText}>
              Asset: <Text style={modalStyles.infoValue}>{item.asset}</Text>
            </Text>
          </View>
        )}
        
        {/* Reported Issue */}
        {item.reported_issue && (
          <View style={modalStyles.infoRow}>
            <Icon name="report-problem" size={16} color="#6B7280" style={modalStyles.rowIcon} />
            <Text style={modalStyles.infoText}>
              Issue: <Text style={modalStyles.infoValue}>{truncateText(item.reported_issue, 40)}</Text>
            </Text>
          </View>
        )}
        
        {/* Work Type and Priority */}
        <View style={modalStyles.rowContainer}>
          {item.work_type && (
            <View style={modalStyles.chip}>
              <Icon name="category" size={14} color="#4B5563" />
              <Text style={modalStyles.chipText}>{item.work_type}</Text>
            </View>
          )}
          
          {item.priority && (
            <View style={[modalStyles.chip, getPriorityStyle(item.priority)]}>
              <Icon 
                name="flag" 
                size={14} 
                color={
                  item.priority === 'High' ? '#DC2626' :
                  item.priority === 'Medium' ? '#D97706' :
                  '#059669'
                } 
              />
              <Text style={modalStyles.chipText}>{item.priority} Priority</Text>
            </View>
          )}
        </View>
        
        {/* Technician */}
        {item.technician && (
          <View style={modalStyles.infoRow}>
            <Icon name="engineering" size={16} color="#6B7280" style={modalStyles.rowIcon} />
            <Text style={modalStyles.infoText}>
              Technician: <Text style={modalStyles.infoValue}>{item.technician}</Text>
            </Text>
          </View>
        )}
        
        {/* Cost Information */}
        {(item.total_cost || item.parts_cost || item.labor_hours) && (
          <View style={modalStyles.costContainer}>
            {item.total_cost && (
              <View style={modalStyles.costItem}>
                <Text style={modalStyles.costLabel}>Total Cost</Text>
                <Text style={modalStyles.costValue}>{formatCurrency(item.total_cost)}</Text>
              </View>
            )}
            
            {item.parts_cost && (
              <View style={modalStyles.costItem}>
                <Text style={modalStyles.costLabel}>Parts Cost</Text>
                <Text style={modalStyles.costValue}>{formatCurrency(item.parts_cost)}</Text>
              </View>
            )}
            
            {item.labor_hours && (
              <View style={modalStyles.costItem}>
                <Text style={modalStyles.costLabel}>Labor Hours</Text>
                <Text style={modalStyles.costValue}>{item.labor_hours} hrs</Text>
              </View>
            )}
          </View>
        )}
        
        {/* Dates */}
        <View style={modalStyles.datesContainer}>
          {item.report_date && (
            <View style={modalStyles.dateItem}>
              <Icon name="event-note" size={14} color="#6B7280" />
              <Text style={modalStyles.dateLabel}>Reported: </Text>
              <Text style={modalStyles.dateValue}>{formatDisplayDate(item.report_date)}</Text>
            </View>
          )}
          
          {item.completion_date && (
            <View style={modalStyles.dateItem}>
              <Icon name="event-available" size={14} color="#6B7280" />
              <Text style={modalStyles.dateLabel}>Completed: </Text>
              <Text style={modalStyles.dateValue}>{formatDisplayDate(item.completion_date)}</Text>
            </View>
          )}
        </View>

              {/* Photo Preview */}
      {item.photos && item.photos !== 'None' && item.photos !== '/media/%5B%5D' && (
        <TouchableOpacity
          style={modalStyles.photoRow}
          onPress={() => openImagePreview(item.photos)}
          activeOpacity={0.7}
        >
          <Icon name="image" size={18} color="#3B82F6" />
          <Text style={modalStyles.photoText}>View Uploaded Photo</Text>
        </TouchableOpacity>
      )}

        
        {/* Created date */}
        {item.created_at && (
          <Text style={modalStyles.createdText}>
            Created: {formatDisplayDate(item.created_at)} at {formatDisplayTime(item.created_at)}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  // Render recent materials section
  const renderRecentMaterials = () => {
    if (loadingMaterials) {
      return (
        <View style={dashboardStyles.loadingContainer}>
          <ActivityIndicator size="small" color="#3B82F6" />
          <Text style={dashboardStyles.loadingText}>Loading materials...</Text>
        </View>
      );
    }

    if (errorMaterials) {
      return (
        <View style={dashboardStyles.errorContainer}>
          <Icon name="error-outline" size={24} color="#EF4444" />
          <Text style={dashboardStyles.errorText}>Failed to load materials</Text>
        </View>
      );
    }

    if (recentMaterials.length === 0) {
      return (
        <View style={dashboardStyles.emptyState}>
          <Icon name="inventory" size={32} color="#9CA3AF" />
          <Text style={dashboardStyles.emptyStateText}>No recent material requests</Text>
        </View>
      );
    }

    return (
      <View style={dashboardStyles.listContent}>
        {recentMaterials.map(renderMaterialItem)}
      </View>
    );
  };

  // Render recent site reports section
  const renderRecentSiteReports = () => {
    if (loadingSiteReports) {
      return (
        <View style={dashboardStyles.loadingContainer}>
          <ActivityIndicator size="small" color="#3B82F6" />
          <Text style={dashboardStyles.loadingText}>Loading site reports...</Text>
        </View>
      );
    }

    if (errorSiteReports) {
      return (
        <View style={dashboardStyles.errorContainer}>
          <Icon name="error-outline" size={24} color="#EF4444" />
          <Text style={dashboardStyles.errorText}>Failed to load site reports</Text>
        </View>
      );
    }

    if (recentSiteReports.length === 0) {
      return (
        <View style={dashboardStyles.emptyState}>
          <Icon name="description" size={32} color="#9CA3AF" />
          <Text style={dashboardStyles.emptyStateText}>No recent site reports</Text>
        </View>
      );
    }

    return (
      <View style={dashboardStyles.listContent}>
        {recentSiteReports.map(renderReportItem)}
      </View>
    );
  };

  // Render work orders list in modal
  const renderWorkOrdersList = () => {
    if (loadingWorkOrders) {
      return (
        <View style={modalStyles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={modalStyles.loadingText}>Loading work orders...</Text>
        </View>
      );
    }

    if (errorWorkOrders) {
      return (
        <View style={modalStyles.errorContainer}>
          <Icon name="error-outline" size={48} color="#EF4444" />
          <Text style={modalStyles.errorText}>Failed to load work orders</Text>
          <TouchableOpacity 
            style={modalStyles.retryButton}
            onPress={fetchWorkOrders}
          >
            <Text style={modalStyles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (workOrders.length === 0) {
      return (
        <View style={modalStyles.emptyState}>
          <Icon name="assignment" size={48} color="#9CA3AF" />
          <Text style={modalStyles.emptyStateTitle}>No Work Orders</Text>
          <Text style={modalStyles.emptyStateText}>
            You don't have any work orders yet.
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={workOrders}
        renderItem={renderWorkOrderItem}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={true}
        contentContainerStyle={modalStyles.listContent}
        style={modalStyles.flatList}
      />
    );
  };

  const renderModuleCard = (module) => (
    <TouchableOpacity
      key={module.id}
      style={dashboardStyles.moduleCard}
      onPress={module.onPress}
      activeOpacity={0.7}
    >
      <View style={[dashboardStyles.moduleIcon, { backgroundColor: module.bgColor }]}>
        <Text style={{ fontSize: 20 }}>{module.icon}</Text>
      </View>
      <Text style={dashboardStyles.moduleTitle}>{module.title}</Text>
      <Text style={dashboardStyles.moduleDescription}>{module.description}</Text>
    </TouchableOpacity>
  );

  const openImagePreview = (photoPath) => {
  if (!photoPath || photoPath === 'None' || photoPath === '/media/%5B%5D') return;

  const fullUrl = `https://epc001.pythonanywhere.com${photoPath}`;
  setPreviewImageUrl(fullUrl);
  setImagePreviewVisible(true);
};

const closeImagePreview = () => {
  setImagePreviewVisible(false);
  setPreviewImageUrl(null);
};


  return (
    <SafeAreaView style={dashboardStyles.safeArea}>
      <ScrollView 
        style={dashboardStyles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3B82F6']}
            tintColor="#3B82F6"
          />
        }
      >
        {/* Header */}
        <View style={dashboardStyles.header}>
          <View style={{ flex: 1 }}>
            <Text style={dashboardStyles.headerTitle}>Dashboard</Text>
            <Text style={dashboardStyles.headerSubtitle}>
              Welcome back! Manage your construction site efficiently
            </Text>
          </View>
          
          {/* Refresh button */}
          <TouchableOpacity 
            onPress={handleRefresh}
            style={{
              padding: 8,
              borderRadius: 20,
              backgroundColor: '#F3F4F6',
              marginLeft: 10,
            }}
          >
            <Icon name="refresh" size={24} color="#3B82F6" />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View style={dashboardStyles.contentContainer}>
          {/* Modules Section */}
          <Text style={dashboardStyles.sectionTitle}>Quick Actions</Text>
          <View style={dashboardStyles.modulesContainer}>
            {modules.map(renderModuleCard)}
          </View>

          {/* WORK ORDERS BUTTON */}
          <TouchableOpacity
            style={styles.workOrdersButton}
            onPress={openWorkOrdersModal}
            activeOpacity={0.7}
          >
            <View style={styles.workOrdersButtonContent}>
              <Icon name="assignment" size={24} color="#3B82F6" />
              <Text style={styles.workOrdersButtonText}>Work Orders</Text>
            </View>
          </TouchableOpacity>

          {/* Recent Material Requests */}
          <View style={dashboardStyles.listContainer}>
            <View style={[dashboardStyles.listHeader, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
              <Text style={dashboardStyles.listTitle}>Recent Material Requests</Text>
              <TouchableOpacity onPress={() => navigation.navigate('MaterialsList')}>
                <Text style={dashboardStyles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            
            {renderRecentMaterials()}
          </View>

          {/* Recent Site Reports List */}
          <View style={dashboardStyles.listContainer}>
            <View style={[dashboardStyles.listHeader, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
              <Text style={dashboardStyles.listTitle}>Recent Site Reports</Text>
              <TouchableOpacity onPress={() => navigation.navigate('SiteExecutionReportScreen')}>
                <Text style={dashboardStyles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            
            {renderRecentSiteReports()}
          </View>
        </View>
      </ScrollView>

      {/* Work Orders Modal */}
      <Modal
        animationType="none"
        transparent={true}
        visible={workOrdersModalVisible}
        onRequestClose={closeWorkOrdersModal}
      >
        <View style={modalStyles.modalOverlay}>
          <TouchableOpacity 
            style={modalStyles.backdrop}
            activeOpacity={1}
            onPress={closeWorkOrdersModal}
          />
          <Animated.View 
            style={[
              modalStyles.modalContainer,
              {
                transform: [{ translateY: slideAnim }]
              }
            ]}
          >
            {/* Modal Header */}
            <View style={modalStyles.modalHeader}>
              <View style={modalStyles.modalHandle} />
              <View style={modalStyles.modalTitleContainer}>
                <Text style={modalStyles.modalTitle}>Work Orders</Text>
                <TouchableOpacity onPress={closeWorkOrdersModal}>
                  <Icon name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>
              <Text style={modalStyles.modalSubtitle}>
                {workOrders.length} work order{workOrders.length !== 1 ? 's' : ''} found
              </Text>
            </View>

            {/* Modal Content - CHANGED TO SCROLLVIEW */}
            <View
              style={modalStyles.modalContent}
              showsVerticalScrollIndicator={true}
            >
              {renderWorkOrdersList()}
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* Image Preview Modal */}
<Modal
  visible={imagePreviewVisible}
  transparent={true}
  animationType="fade"
  onRequestClose={closeImagePreview}
>
  <View style={modalStyles.imageModalOverlay}>
    <View style={modalStyles.imageModalHeader}>
      <TouchableOpacity onPress={closeImagePreview}>
        <Icon name="close" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>

    {previewImageUrl && (
      <View style={modalStyles.imageContainer}>
        <Image
          source={{ uri: previewImageUrl }}
          style={modalStyles.fullImage}
          resizeMode="contain"
        />
      </View>
    )}
  </View>
</Modal>

    </SafeAreaView>
  );
};

// Main styles
const styles = StyleSheet.create({
  workOrdersButton: {
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    backgroundColor: '#EFF6FF', // Light blue background
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed', // Dashed border
    borderColor: '#3B82F6', // Blue border color
    alignItems: 'center',
    justifyContent: 'center',
  },
  workOrdersButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  workOrdersButtonText: {
    marginLeft: 12,
    fontSize: 18,
    fontWeight: '600',
    color: '#3B82F6', // Blue text color
  },
});

// Modal styles
const modalStyles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: height * 0.9, // Increased to 90% of screen
    width: width,
  },
  modalHeader: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#D1D5DB',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  modalContent: {
    flex: 1,
  },
  listContent: {
    padding: 20,
    paddingBottom: 40, // Added bottom padding for better scrolling
  },
  flatList: {
    flex: 1,
  },
  workOrderItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  workOrderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  workOrderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    marginRight: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  rowIcon: {
    marginRight: 8,
    width: 20,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  infoValue: {
    fontWeight: '500',
    color: '#374151',
  },
  rowContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4B5563',
    marginLeft: 4,
  },
  priorityHigh: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  priorityMedium: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  priorityLow: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  costContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  costItem: {
    alignItems: 'center',
    flex: 1,
  },
  costLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2,
  },
  costValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  datesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dateLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  dateValue: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  createdText: {
    fontSize: 11,
    color: '#9CA3AF',
    fontStyle: 'italic',
    marginTop: 4,
  },
  // Status Badge Styles
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusPending: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
  },
  statusAssigned: {
    backgroundColor: '#DBEAFE',
    borderColor: '#93C5FD',
  },
  statusInProgress: {
    backgroundColor: '#A5F3FC',
    borderColor: '#67E8F9',
  },
  statusCompleted: {
    backgroundColor: '#D1FAE5',
    borderColor: '#A7F3D0',
  },
  statusRejected: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  statusOnHold: {
    backgroundColor: '#E5E7EB',
    borderColor: '#D1D5DB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    minHeight: 200,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    minHeight: 200,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#3B82F6',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    minHeight: 200,
  },
  emptyStateTitle: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#4B5563',
  },
  emptyStateText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  photoRow: {
  flexDirection: 'row',
  alignItems: 'center',
  marginTop: 10,
  paddingVertical: 6,
},

photoText: {
  marginLeft: 8,
  fontSize: 14,
  color: '#3B82F6',
  fontWeight: '500',
},

imageModalOverlay: {
  flex: 1,
  backgroundColor: 'rgba(0,0,0,0.9)',
  justifyContent: 'center',
  alignItems: 'center',
},

imageModalHeader: {
  position: 'absolute',
  top: 50,
  right: 20,
  zIndex: 10,
},

imageContainer: {
  width: '100%',
  height: '100%',
  justifyContent: 'center',
  alignItems: 'center',
},

fullImage: {
  width: '100%',
  height: '80%',
},

});

export default DashboardScreen;