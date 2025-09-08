variable "project_id" {
  description = "GCP project ID where API Gateway will be deployed."
  type        = string
}

variable "region" {
  description = "Region for the API Gateway (e.g., us-central1)."
  type        = string
  default     = "us-central1"
}

variable "api_id" {
  description = "Logical API identifier (must be unique per project)."
  type        = string
  default     = "example-api"
}

variable "api_display_name" {
  description = "Human-readable display name for the API."
  type        = string
  default     = "Example API"
}

variable "api_config_id" {
  description = "Versioned API config ID (change to roll out new configs safely)."
  type        = string
  default     = "v1"
}

variable "gateway_id" {
  description = "Gateway identifier (must be unique within the region)."
  type        = string
  default     = "example-gateway"
}

variable "gateway_display_name" {
  description = "Human-readable display name for the gateway."
  type        = string
  default     = "Example Gateway"
}

variable "openapi_spec_path" {
  description = "Path to the OpenAPI specification used by API Gateway."
  type        = string
  default     = "gateway-openapi.yaml"
}

variable "enable_service_enablement" {
  description = "If true, enable required APIs in the project before creating resources."
  type        = bool
  default     = true
}