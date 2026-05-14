targetScope = 'resourceGroup'

@description('Azure region for all resources in the Azure MCP Multi-Agent Demo.')
param location string = resourceGroup().location

@description('Name of the Azure Container App that hosts the Azure MCP Server.')
param acaName string = 'azure-mcp-demo-server'

@description('Globally unique storage account name used by the MCP storage tools.')
param storageAccountName string

@description('Name of the Azure AI Foundry AI Services account.')
param foundryAccountName string

@description('Optional additional storage account resource IDs to authorize for storage namespace access.')
param storageResourceIds array = []

@description('Optional existing AI Foundry project resource ID whose managed identity should receive the MCP Entra app role.')
param foundryProjectResourceId string = ''

@description('Resource groups where the Azure MCP Server managed identity should receive Reader access.')
param readerResourceGroupNames array = []

@description('Optional VM resource IDs where the Azure MCP Server managed identity should receive Monitoring Reader access.')
param monitoredVmResourceIds array = []

var namePrefix = take(toLower('${replace(acaName, '_', '-')}-${uniqueString(resourceGroup().id)}'), 40)
var entraUniqueName = toLower('mcp-${uniqueString(subscription().subscriptionId, resourceGroup().id, acaName)}')
var foundryProjectSegments = split(foundryProjectResourceId, '/')

resource existingFoundryProject 'Microsoft.CognitiveServices/accounts/projects@2024-10-01' existing = if (!empty(foundryProjectResourceId)) {
  scope: resourceGroup(subscription().subscriptionId, foundryProjectSegments[4])
  name: '${foundryProjectSegments[8]}/${foundryProjectSegments[10]}'
}

module aiFoundry 'modules/ai-foundry.bicep' = {
  name: 'aiFoundry'
  params: {
    accountName: foundryAccountName
    location: location
  }
}

module monitoring 'modules/monitoring.bicep' = {
  name: 'monitoring'
  params: {
    location: location
    namePrefix: namePrefix
  }
}

module entraApp 'modules/entra-app.bicep' = {
  name: 'entraApp'
  params: {
    displayName: 'Azure MCP Demo Server API'
    uniqueName: entraUniqueName
  }
}

module storage 'modules/storage.bicep' = {
  name: 'storage'
  params: {
    location: location
    storageAccountName: storageAccountName
  }
}

module acaMcpServer 'modules/aca-mcp-server.bicep' = {
  name: 'acaMcpServer'
  params: {
    appInsightsConnectionString: monitoring.outputs.appInsightsConnectionString
    azureAdClientId: entraApp.outputs.clientId
    azureAdTenantId: tenant().tenantId
    containerAppName: acaName
    environmentName: '${acaName}-env'
    location: location
    logAnalyticsWorkspaceName: monitoring.outputs.lawName
    namespaces: [
      'storage'
      'advisor'
      'compute'
      'monitor'
    ]
  }
}

module roleAssignments 'modules/role-assignments.bicep' = {
  name: 'roleAssignments'
  params: {
    containerAppPrincipalId: acaMcpServer.outputs.principalId
    entraAppRoleId: entraApp.outputs.appRoleId
    entraAppServicePrincipalId: entraApp.outputs.servicePrincipalId
    foundryPrincipalId: empty(foundryProjectResourceId) ? aiFoundry.outputs.projectPrincipalId : existingFoundryProject!.identity.principalId
    logAnalyticsWorkspaceName: monitoring.outputs.lawName
    storageAccountName: storage.outputs.storageName
  }
}

output CONTAINER_APP_URL string = 'https://${acaMcpServer.outputs.fqdn}'
output ENTRA_APP_CLIENT_ID string = entraApp.outputs.clientId
output AZURE_RESOURCE_GROUP string = resourceGroup().name
output LAW_RESOURCE_ID string = monitoring.outputs.lawId
output READER_ROLE_ASSIGNMENT_COMMANDS array = [for rgName in readerResourceGroupNames: 'az role assignment create --assignee-object-id ${acaMcpServer.outputs.principalId} --assignee-principal-type ServicePrincipal --role Reader --scope /subscriptions/${subscription().subscriptionId}/resourceGroups/${rgName}']
output MONITORING_ROLE_ASSIGNMENT_COMMANDS array = [for vmId in monitoredVmResourceIds: 'az role assignment create --assignee-object-id ${acaMcpServer.outputs.principalId} --assignee-principal-type ServicePrincipal --role "Monitoring Reader" --scope ${vmId}']
output ADDITIONAL_STORAGE_ROLE_ASSIGNMENT_COMMANDS array = [for storageId in storageResourceIds: 'az role assignment create --assignee-object-id ${acaMcpServer.outputs.principalId} --assignee-principal-type ServicePrincipal --role Reader --scope ${storageId}; az role assignment create --assignee-object-id ${acaMcpServer.outputs.principalId} --assignee-principal-type ServicePrincipal --role "Storage Blob Data Reader" --scope ${storageId}']
