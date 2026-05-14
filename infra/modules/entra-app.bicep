extension microsoftGraphV1_0

@description('Display name for the Entra application registration.')
param displayName string = 'Azure MCP Demo Server API'

@description('Unique app registration name used for the identifier URI and deterministic IDs.')
param uniqueName string

var appRoleGuid = guid(uniqueName, 'Mcp.Tools.ReadWrite.All')
var delegatedScopeGuid = guid(uniqueName, 'Mcp.Tools.ReadWrite')

resource mcpEntraApp 'Microsoft.Graph/applications@v1.0' = {
  uniqueName: uniqueName
  displayName: displayName
  signInAudience: 'AzureADMyOrg'
  identifierUris: [
    'api://${uniqueName}'
  ]
  appRoles: [
    {
      id: appRoleGuid
      allowedMemberTypes: [
        'Application'
      ]
      description: 'Allows applications to read and write MCP tools.'
      displayName: 'Mcp.Tools.ReadWrite.All'
      isEnabled: true
      value: 'Mcp.Tools.ReadWrite.All'
    }
  ]
  api: {
    requestedAccessTokenVersion: 2
    oauth2PermissionScopes: [
      {
        id: delegatedScopeGuid
        adminConsentDescription: 'Allows delegated access to read and write MCP tools.'
        adminConsentDisplayName: 'Access MCP tools'
        isEnabled: true
        type: 'User'
        userConsentDescription: 'Allow this app to read and write MCP tools on your behalf.'
        userConsentDisplayName: 'Access MCP tools'
        value: 'Mcp.Tools.ReadWrite'
      }
    ]
  }
}

resource mcpServicePrincipal 'Microsoft.Graph/servicePrincipals@v1.0' = {
  appId: mcpEntraApp.appId
}

output clientId string = mcpEntraApp.appId
output objectId string = mcpEntraApp.id
output servicePrincipalId string = mcpServicePrincipal.id
output appRoleId string = appRoleGuid
