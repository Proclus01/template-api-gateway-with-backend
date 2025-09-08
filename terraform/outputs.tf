# The default hostname you can use immediately. Example: example-gateway-abc123.uc.gateway.dev
output "gateway_default_hostname" {
  description = "API Gateway default hostname."
  value       = google_api_gateway_gateway.example_gateway.default_hostname
}

# Full base URL for convenience.
output "gateway_base_url" {
  description = "Convenience HTTPS base URL for the gateway."
  value       = "https://${google_api_gateway_gateway.example_gateway.default_hostname}"
}

# Handy name of the active API config.
output "api_config_name" {
  description = "Full resource name of the active API config."
  value       = google_api_gateway_api_config.example_api_config.name
}