@description('Azure region for the Container Apps resources.')
param location string

@description('Name of the Container Apps environment.')
param environmentName string

@description('Name of the Azure MCP Server container app.')
param containerAppName string

@description('Microsoft Entra tenant ID used by the MCP server.')
param azureAdTenantId string

@description('Microsoft Entra client ID of the MCP server API application.')
param azureAdClientId string

@description('Namespaces to enable for the Azure MCP Server container.')
param namespaces array = [
  'storage'
  'advisor'
  'compute'
  'monitor'
]

@description('Existing Log Analytics workspace name used by the Container Apps environment.')
param logAnalyticsWorkspaceName string

@description('Application Insights connection string for the MCP server container app.')
param appInsightsConnectionString string

var namespacePairs = [for namespace in namespaces: [
  '--namespace'
  namespace
]]
var namespaceArgs = flatten(namespacePairs)
var containerArgs = concat([
  '--transport'
  'http'
  '--port'
  '8080'
], namespaceArgs)

resource logAnalyticsWorkspace 'Microsoft.OperationalInsights/workspaces@2022-10-01' existing = {
  name: logAnalyticsWorkspaceName
}

resource managedEnvironment 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: environmentName
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logAnalyticsWorkspace.properties.customerId
        sharedKey: logAnalyticsWorkspace.listKeys().primarySharedKey
      }
    }
  }
}

resource containerApp 'Microsoft.App/containerApps@2024-03-01' = {
  name: containerAppName
  location: location
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    managedEnvironmentId: managedEnvironment.id
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        allowInsecure: false
        external: true
        targetPort: 8080
        transport: 'http'
      }
    }
    template: {
      containers: [
        {
          name: 'azure-mcp-server'
          image: 'mcr.microsoft.com/azure-sdk/azure-mcp:latest'
          args: containerArgs
          env: [
            {
              name: 'AZURE_AD_TENANT_ID'
              value: azureAdTenantId
            }
            {
              name: 'AZURE_AD_CLIENT_ID'
              value: azureAdClientId
            }
            {
              name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
              value: appInsightsConnectionString
            }
          ]
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
        }
      ]
      scale: {
        minReplicas: 0
        maxReplicas: 10
        rules: [
          {
            name: 'http-concurrency'
            http: {
              metadata: {
                concurrentRequests: '100'
              }
            }
          }
        ]
      }
    }
  }
}

output fqdn string = containerApp.properties.configuration.ingress.fqdn
output containerAppId string = containerApp.id
output principalId string = containerApp.identity.principalId
