import { StyleSheet } from 'react-native';

export const dashboardStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  safeArea: {
    flex: 1,
  },
 header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
  },
  
  logoutButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  contentContainer: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  modulesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  moduleCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  moduleIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  moduleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  moduleDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  listContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  listItemTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 2,
  },
  listItemSubtitle: {
    fontSize: 12,
    color: '#6B7280',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '500',
  },
  pendingStatus: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
  },
  approvedStatus: {
    backgroundColor: '#D1FAE5',
    color: '#065F46',
  },
  submittedStatus: {
    backgroundColor: '#DBEAFE',
    color: '#1E40AF',
  },
  dateText: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  errorText: {
    fontSize: 14,
    color: '#EF4444',
    textAlign: 'center',
    marginTop: 8,
  },
  // Add these to your dashboardStyles object
progressContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  marginTop: 6,
  marginBottom: 6,
},
progressBarBackground: {
  flex: 1,
  height: 6,
  backgroundColor: '#E5E7EB',
  borderRadius: 3,
  marginRight: 8,
  overflow: 'hidden',
},
progressBarFill: {
  height: '100%',
  backgroundColor: '#3B82F6',
  borderRadius: 3,
},
progressText: {
  fontSize: 12,
  fontWeight: '600',
  color: '#374151',
  minWidth: 30,
},
// Update these in your dashboardStyles object
paymentStatusRow: {
  flexDirection: 'row',
  alignItems: 'center',
  marginTop: 6,
  marginBottom: 6,
  justifyContent: 'space-between',
},
paymentIndicatorContainer: {
  flexDirection: 'row',
  alignItems: 'center',
},
paymentIndicator: {
  width: 20,
  height: 20,
  borderRadius: 12,
  alignItems: 'center',
  justifyContent: 'center',
  marginRight: 6,
  borderWidth: 2,
},
paymentIndicatorCompleted: {
  backgroundColor: '#D1FAE5',
  borderColor: '#10B981',
},
paymentIndicatorPending: {
  backgroundColor: '#FEE2E2',
  borderColor: '#EF4444',
},
paymentStatusLabel: {
  fontSize: 12,
  fontWeight: '500',
},
paymentLabelCompleted: {
  color: '#065F46',
},
paymentLabelPending: {
  color: '#991B1B',
},
priceText: {
  fontSize: 13,
  fontWeight: '600',
  color: '#111827',
  backgroundColor: '#F3F4F6',
  paddingHorizontal: 8,
  paddingVertical: 4,
  borderRadius: 6,
},
viewAllText: {
  fontSize: 14,
  color: '#3B82F6',
  fontWeight: '500',
  marginTop: -10,  
},
  listHeader: {
    marginBottom: 12,
  },
  priorityContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  marginTop: 4,
},
priorityDot: {
  width: 8,
  height: 8,
  borderRadius: 4,
  marginRight: 6,
},
priorityHigh: {
  backgroundColor: '#EF4444',
},
priorityMedium: {
  backgroundColor: '#F59E0B',
},
priorityLow: {
  backgroundColor: '#10B981',
},
priorityText: {
  fontSize: 12,
  fontWeight: '500',
},
priorityTextHigh: {
  color: '#EF4444',
},
priorityTextMedium: {
  color: '#F59E0B',
},
priorityTextLow: {
  color: '#10B981',
},
assignedContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  marginTop: 4,
},
assignedText: {
  fontSize: 12,
  color: '#6B7280',
  marginLeft: 4,
},
completedStatus: {
  backgroundColor: '#D1FAE5',
  borderColor: '#10B981',
},
onHoldStatus: {
  backgroundColor: '#FEF3C7',
  borderColor: '#F59E0B',
},
});