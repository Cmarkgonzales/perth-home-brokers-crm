export { demoNotifications } from '@/data/demo/notifications'
export type { AppNotification, NotificationKind } from '@/data/demo/notifications'
export { demoClients, demoClient } from '@/data/demo/clients'
export { demoDeals, demoDeal } from '@/data/demo/deals'
export { demoLeads, demoLead } from '@/data/demo/leads'
export { demoDocuments } from '@/data/demo/documents'
export { demoActivities } from '@/data/demo/activities'
export { demoApprovals } from '@/data/demo/approvals'
export { demoTasks } from '@/data/demo/tasks'
export { demoCommunications } from '@/data/demo/communications'
export {
  demoCommissions,
  getCommissionByDealId,
  getCommissionSummary,
  summariseCommissions,
} from '@/data/demo/commissions'
export {
  demoLandLots,
  demoHouseDesigns,
  demoPackageExtras,
  demoPackageConfigs,
  demoCatalogTemplates,
  calculatePackageTotal,
  estimateRepayment,
  getCatalogTemplateById,
} from '@/data/demo/packages'
export {
  getClientById,
  getDealById,
  getLeadById,
  getDealsByClientId,
  getActiveDealForClient,
  getActivitiesByDealId,
  getDocumentsByDealId,
  getMissingDocumentsForDeal,
  getDocumentById,
  getTasksByDealId,
  getOpenTasks,
  getApprovalById,
  getPendingApprovals,
  getPendingApprovalCount,
  getApprovalsByDealId,
  getPackageConfigForDeal,
  getCommunicationsByClientId,
  getDocumentsGroupedByDeal,
  getDealDocumentsDetail,
  getPipelineCounts,
  getActiveDealsCount,
  getNewLeadsCount,
  getAtRiskDealsCount,
  getPipelineValue,
  getAttentionItems,
  getPipelineGroupCounts,
  getDealBoardFlag,
  getDealBoardColumns,
  getOverdueApprovalCount,
  getMissingRequiredDocumentCount,
  filterDealsByStage,
  filterDeals,
  filterLeadsByStatus,
  isLeadStatus,
  isDueDateOverdue,
  searchCrmRecords,
} from '@/data/demo/helpers'
export { getDashboardSnapshot } from '@/data/demo/dashboard'
export {
  demoFinanceWorkspace,
  getSeedFinanceWorkspace,
} from '@/data/demo/finance'
export {
  demoCatalogInvoiceTemplates,
  getCatalogInvoiceTemplateById,
} from '@/data/demo/invoice-templates'
export type {
  AttentionItem,
  PipelineStageCount,
  DocumentsByDeal,
  DealDocumentsPageData,
  DealBoardFlag,
  DealBoardFlagTone,
  DealBoardCard,
  DealBoardColumn,
} from '@/data/demo/helpers'
