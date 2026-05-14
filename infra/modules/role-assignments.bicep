extension microsoftGraphV1_0

@description('Principal ID of the Azure Container App managed identity.')
param containerAppPrincipalId string

@description('Name of the storage account deployed in the current resource group.')
param storageAccountName string

@description('Name of the Log Analytics workspace that should grant reader access.')
param logAnalyticsWorkspaceName string

@description('Object ID of the Entra service principal that exposes the MCP app role.')
param entraAppServicePrincipalId string

@description('App role ID to assign to the AI Foundry managed identity.')
param entraAppRoleId string

@description('Principal ID of the AI Foundry managed identity that receives the app role assignment.')
param foundryPrincipalId string

var readerRoleDefinitionId = 'acdd72a7-3385-48ef-bd42-f606fba81ae7'
var storageBlobDataReaderRoleDefinitionId = '2a2b9908-6ea1-4ae2-8e65-a410df84e7d1'
var logAnalyticsReaderRoleDefinitionId = '73c42c96-874c-492b-b04d-ab87d138a893'

resource storageAccount 'Microsoft.Storage/storageAccounts@2023-05-01' existing = {
  name: storageAccountName
}

resource logAnalyticsWorkspace 'Microsoft.OperationalInsights/workspaces@2022-10-01' existing = {
  name: logAnalyticsWorkspaceName
}

resource storageBlobReaderAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(storageAccount.id, containerAppPrincipalId, storageBlobDataReaderRoleDefinitionId)
  scope: storageAccount
  properties: {
    principalId: containerAppPrincipalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', storageBlobDataReaderRoleDefinitionId)
  }
}

resource storageReaderAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(storageAccount.id, containerAppPrincipalId, readerRoleDefinitionId)
  scope: storageAccount
  properties: {
    principalId: containerAppPrincipalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', readerRoleDefinitionId)
  }
}

resource logAnalyticsReaderAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(logAnalyticsWorkspace.id, containerAppPrincipalId, logAnalyticsReaderRoleDefinitionId)
  scope: logAnalyticsWorkspace
  properties: {
    principalId: containerAppPrincipalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', logAnalyticsReaderRoleDefinitionId)
  }
}

resource foundryAppRoleAssignment 'Microsoft.Graph/appRoleAssignedTo@v1.0' = {
  appRoleId: entraAppRoleId
  principalId: foundryPrincipalId
  resourceId: entraAppServicePrincipalId
}
