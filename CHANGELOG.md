# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2025-05-13

### Added

- Initial release of Qualys MCP Server
- **7 workflow tools**:
  - `qualys_investigate` — Deep-dive any CVE, threat actor, hostname, IP, or free-text topic
  - `qualys_assess_risk` — Cross-domain risk assessment (VMs, cloud, web apps, certificates)
  - `qualys_check_compliance` — Compliance posture checking (PCI, HIPAA, CIS, NIST, SOC2)
  - `qualys_plan_remediation` — Patch priorities, deployment status, mitigation coverage
  - `qualys_security_overview` — Daily/weekly/monthly security briefing
  - `qualys_reports` — Report generation, listing, download, status
  - `qualys_cache_status` — View and clear API response caches
- **11 aggregator modules**: VMDR, KB, ETM, WAS, CDR, FIM, EDR, CertView, PM, CSAM, Compliance
- **13 PODs supported**: US1-4, EU1-3, IN1, CA1, AE1, UK1, AU1, KSA1
- In-memory TTL cache with configurable expiry
- SSRF protection on all HTTP requests
- Basic Auth for Qualys API
- XML and JSON response parsing
- VS Code extension with auto-registration and configuration UI
- CI pipeline with Node 20/22 matrix (typecheck, lint, format, test, coverage, build)
- Release pipeline with npm publish and GitHub Release
