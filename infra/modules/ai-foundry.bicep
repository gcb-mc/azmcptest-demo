@description('Azure region for the AI Foundry resources.')
param location string

@description('Name of the Azure AI Services account that hosts the Foundry project.')
param accountName string

@description('Name of the AI Foundry project to create under the AI Services account.')
param projectName string = 'proj-default'

resource aiServicesAccount 'Microsoft.CognitiveServices/accounts@2024-10-01' = {
  name: accountName
  location: location
  kind: 'AIServices'
  identity: {
    type: 'SystemAssigned'
  }
  sku: {
    name: 'S0'
  }
  properties: {
    customSubDomainName: accountName
  }
}

resource foundryProject 'Microsoft.CognitiveServices/accounts/projects@2024-10-01' = {
  parent: aiServicesAccount
  name: projectName
  location: location
  kind: 'project'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    description: 'Default Azure MCP Multi-Agent Demo project.'
    displayName: projectName
  }
}

output accountId string = aiServicesAccount.id
output projectId string = foundryProject.id
output endpoint string = aiServicesAccount.properties.endpoint
output principalId string = aiServicesAccount.identity.principalId
output projectPrincipalId string = foundryProject.identity.principalId
