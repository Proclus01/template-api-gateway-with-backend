# Optionally enable required services in the project (recommended for fresh projects).
resource "google_project_service" "apigateway" {
  count                      = var.enable_service_enablement ? 1 : 0
  project                    = var.project_id
  service                    = "apigateway.googleapis.com"
  disable_on_destroy         = false
}

# Create the API container (logical API).
resource "google_api_gateway_api" "example_api" {
  provider     = google-beta
  project      = var.project_id
  api_id       = var.api_id
  display_name = var.api_display_name

  depends_on = [
    google_project_service.apigateway
  ]
}

# Create an API config version from your OpenAPI document.
# Notes:
# - We pass both the path and the base64-encoded contents as required by API Gateway.
# - lifecycle.create_before_destroy allows zero-downtime config upgrades when api_config_id changes.
resource "google_api_gateway_api_config" "example_api_config" {
  provider      = google-beta
  project       = var.project_id
  api           = google_api_gateway_api.example_api.api_id
  api_config_id = var.api_config_id

  # IMPORTANT:
  # Your OpenAPI spec (gateway-openapi.yaml) uses x-google-backend with disable_auth: true
  # so the original client Authorization header reaches Cloud Run unchanged.
  # Ensure your Cloud Run services allow unauthenticated invocation OR handle ingress appropriately.

  openapi_documents {
    document {
      path     = var.openapi_spec_path
      contents = filebase64(var.openapi_spec_path)
    }
  }

  lifecycle {
    create_before_destroy = true
  }

  depends_on = [
    google_api_gateway_api.example_api
  ]
}

# Create the API Gateway instance bound to the above config.
resource "google_api_gateway_gateway" "example_gateway" {
  provider     = google-beta
  project      = var.project_id
  region       = var.region
  gateway_id   = var.gateway_id
  display_name = var.gateway_display_name
  api_config   = google_api_gateway_api_config.example_api_config.name

  depends_on = [
    google_api_gateway_api_config.example_api_config
  ]
}