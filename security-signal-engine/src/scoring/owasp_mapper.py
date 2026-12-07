"""
OWASP Top 10:2025 runtime mapping for findings.

Maps vuln_type and CWE identifiers to the current OWASP Top 10:2025
categories with honest coverage confidence levels, directly implementing
the coverage table from the owasp-top-10-testing skill.

Coverage levels follow the skill definitions:
  - Strong:        Exploit-validated by automated agents.
  - Partial:       Some aspects testable; others require source/infra/manual review.
  - Not testable:  Cannot be assessed from outside (e.g. A09 logging).

This module also generates explicit coverage gap records for categories
that are not fully assessable, as required by the application-security-testing
and owasp-top-10-testing skills: "State plainly what was NOT tested."
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from src.models.schemas import (
    CoverageGap,
    EnrichedFinding,
    OWASPCoverageSummary,
)


# ---------------------------------------------------------------------------
# OWASP Top 10:2025 Category Definitions
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class OWASPCategory:
    """Definition of a single OWASP Top 10:2025 category."""
    id: str
    name: str
    max_coverage: str  # Best possible coverage via automated scanning
    notes: str         # Honest limitations


OWASP_TOP_10_2025: list[OWASPCategory] = [
    OWASPCategory(
        id="A01", name="Broken Access Control",
        max_coverage="Strong",
        notes="Cross-user/tenant access, privilege escalation, IDOR, and SSRF are "
              "exploit-validated. Needs two accounts plus a privileged one to fully prove "
              "authorization flaws.",
    ),
    OWASPCategory(
        id="A02", name="Security Misconfiguration",
        max_coverage="Strong",
        notes="Debug endpoints, verbose errors, permissive CORS, missing hardening, "
              "default credentials, exposed admin surfaces.",
    ),
    OWASPCategory(
        id="A03", name="Software Supply Chain Failures",
        max_coverage="Partial",
        notes="Version fingerprinting and dependency review when source is supplied. "
              "Build-system and distribution-infrastructure compromise is out of scope "
              "for a runtime scan — pair with SCA plus build-provenance controls.",
    ),
    OWASPCategory(
        id="A04", name="Cryptographic Failures",
        max_coverage="Partial",
        notes="Transport config, unencrypted data in transit, secrets and tokens "
              "leaked in responses. At-rest crypto and key management need source or "
              "infrastructure review.",
    ),
    OWASPCategory(
        id="A05", name="Injection",
        max_coverage="Strong",
        notes="SQL/NoSQL/command/template injection and XSS, exploit-validated.",
    ),
    OWASPCategory(
        id="A06", name="Insecure Design",
        max_coverage="Partial",
        notes="Business-logic abuse (price/quantity tampering, workflow skipping, race "
              "conditions) is found where reachable; design intent still needs human "
              "review and threat modelling.",
    ),
    OWASPCategory(
        id="A07", name="Authentication Failures",
        max_coverage="Strong",
        notes="Auth bypass, weak session/token handling, password-reset and MFA flaws.",
    ),
    OWASPCategory(
        id="A08", name="Software or Data Integrity Failures",
        max_coverage="Partial",
        notes="Insecure deserialization and unsigned-update paths where reachable; "
              "CI/CD trust boundaries are not runtime-testable.",
    ),
    OWASPCategory(
        id="A09", name="Security Logging & Alerting Failures",
        max_coverage="Not testable",
        notes="Requires reviewing the logging and alerting pipeline — cannot be "
              "assessed from outside. State this rather than reporting it as passed.",
    ),
    OWASPCategory(
        id="A10", name="Mishandling of Exceptional Conditions",
        max_coverage="Partial",
        notes="Agents actively probe error handling and fail-open behavior; "
              "exhaustive coverage of internal error paths needs source review.",
    ),
]

_OWASP_BY_ID = {cat.id: cat for cat in OWASP_TOP_10_2025}


# ---------------------------------------------------------------------------
# Vuln-type → OWASP category mapping
# ---------------------------------------------------------------------------
# Each entry is (category_id, coverage_for_this_vuln_type).

_VULN_TYPE_MAP: dict[str, tuple[str, str]] = {
    # A01: Broken Access Control (incl. SSRF)
    "IDOR":                     ("A01", "Strong"),
    "SSRF":                     ("A01", "Strong"),
    "MISSING_AUTH":             ("A01", "Strong"),
    "PATH_TRAVERSAL":           ("A01", "Strong"),
    "OPEN_REDIRECT":            ("A01", "Partial"),

    # A02: Security Misconfiguration
    "CORS_MISCONFIGURATION":    ("A02", "Strong"),
    "MISSING_SECURITY_HEADER":  ("A02", "Strong"),
    "CLICKJACKING":             ("A02", "Strong"),
    "INFORMATION_DISCLOSURE":   ("A02", "Strong"),

    # A04: Cryptographic Failures
    "INSECURE_CRYPTO":          ("A04", "Partial"),
    "INSECURE_TRANSPORT":       ("A04", "Strong"),
    "WEAK_RANDOMNESS":          ("A04", "Partial"),

    # A05: Injection
    "SQL_INJECTION":            ("A05", "Strong"),
    "COMMAND_INJECTION":        ("A05", "Strong"),
    "RCE":                      ("A05", "Strong"),
    "XSS":                      ("A05", "Strong"),
    "XPATH_INJECTION":          ("A05", "Strong"),
    "LDAP_INJECTION":           ("A05", "Strong"),
    "XXE":                      ("A05", "Strong"),

    # A07: Authentication Failures
    "HARDCODED_SECRET":         ("A07", "Strong"),

    # A08: Software or Data Integrity Failures
    "INSECURE_DESERIALIZATION": ("A08", "Partial"),

    # A06: Insecure Design (partial — business logic)
    "TRUST_BOUNDARY_VIOLATION": ("A06", "Partial"),
}

# CWE → OWASP fallback (when vuln_type is not mapped)
_CWE_MAP: dict[str, tuple[str, str]] = {
    "CWE-89":   ("A05", "Strong"),    # SQL Injection
    "CWE-79":   ("A05", "Strong"),    # XSS
    "CWE-78":   ("A05", "Strong"),    # OS Command Injection
    "CWE-918":  ("A01", "Strong"),    # SSRF
    "CWE-22":   ("A01", "Strong"),    # Path Traversal
    "CWE-639":  ("A01", "Strong"),    # IDOR
    "CWE-862":  ("A01", "Strong"),    # Missing Authorization
    "CWE-863":  ("A01", "Strong"),    # Incorrect Authorization
    "CWE-287":  ("A07", "Strong"),    # Improper Authentication
    "CWE-798":  ("A07", "Strong"),    # Hardcoded Credentials
    "CWE-327":  ("A04", "Partial"),   # Broken Crypto
    "CWE-330":  ("A04", "Partial"),   # Insufficient Randomness
    "CWE-502":  ("A08", "Partial"),   # Deserialization
    "CWE-611":  ("A05", "Strong"),    # XXE
    "CWE-601":  ("A01", "Partial"),   # Open Redirect
    "CWE-942":  ("A02", "Strong"),    # CORS Misconfiguration
    "CWE-614":  ("A02", "Strong"),    # Secure Cookie
    "CWE-1004": ("A02", "Strong"),    # HttpOnly Cookie
    "CWE-16":   ("A02", "Strong"),    # Configuration
}


def map_finding_to_owasp(
    vuln_type: str,
    cwe_id: Optional[str] = None,
) -> tuple[str, str]:
    """
    Map a finding to its OWASP Top 10:2025 category.

    Returns:
        (owasp_category_label, coverage_level)
        e.g. ("A05 Injection", "Strong")
        or ("", "") if no mapping exists.
    """
    # Try vuln_type first (most reliable)
    mapping = _VULN_TYPE_MAP.get(vuln_type.upper())
    if mapping:
        cat_id, coverage = mapping
        cat = _OWASP_BY_ID.get(cat_id)
        if cat:
            return f"{cat.id} {cat.name}", coverage

    # Fall back to CWE
    if cwe_id:
        # Normalize: "CWE-89", "cwe-89", "89" → "CWE-89"
        normalized = cwe_id.upper().strip()
        if not normalized.startswith("CWE-"):
            normalized = f"CWE-{normalized}"
        mapping = _CWE_MAP.get(normalized)
        if mapping:
            cat_id, coverage = mapping
            cat = _OWASP_BY_ID.get(cat_id)
            if cat:
                return f"{cat.id} {cat.name}", coverage

    return "", ""


def generate_owasp_coverage_summary(
    findings: list[EnrichedFinding],
) -> list[OWASPCoverageSummary]:
    """
    Generate a per-category OWASP Top 10:2025 coverage summary.

    For each of the 10 categories, reports:
    - How many findings were mapped to it
    - The best coverage level achieved
    - Honest notes about limitations

    Categories with zero findings still appear with their max_coverage
    and notes, so the report never implies they were tested when they weren't.
    """
    # Count findings per category
    category_counts: dict[str, int] = {cat.id: 0 for cat in OWASP_TOP_10_2025}
    for finding in findings:
        if finding.owasp_category:
            cat_id = finding.owasp_category.split(" ")[0]  # "A05 Injection" → "A05"
            if cat_id in category_counts:
                category_counts[cat_id] += 1

    summaries: list[OWASPCoverageSummary] = []
    for cat in OWASP_TOP_10_2025:
        count = category_counts.get(cat.id, 0)
        # If no findings, the coverage is what the scanner can theoretically do,
        # but no actual testing was performed for that category.
        if count == 0:
            effective_coverage = f"{cat.max_coverage} (no findings in this scan)"
        else:
            effective_coverage = cat.max_coverage

        summaries.append(OWASPCoverageSummary(
            category_id=cat.id,
            category_name=cat.name,
            coverage=effective_coverage,
            findings_count=count,
            notes=cat.notes,
        ))

    return summaries


def generate_coverage_gaps(
    findings: list[EnrichedFinding],
    has_source_code: bool = True,
    has_live_target: bool = False,
    has_multiple_accounts: bool = False,
    has_api_spec: bool = False,
) -> list[CoverageGap]:
    """
    Generate explicit coverage gap records.

    Directly implements the mandate from skills #4 and #9:
    "State plainly what was NOT tested — an empty result set from a truncated
    scan is not a clean bill of health."

    Args:
        findings: The enriched findings list.
        has_source_code: Whether source code was available for the scan.
        has_live_target: Whether a running instance was tested.
        has_multiple_accounts: Whether cross-tenant testing was possible.
        has_api_spec: Whether a local API contract was analyzed.
    """
    gaps: list[CoverageGap] = []

    # A09 is ALWAYS a gap — cannot be tested from outside
    gaps.append(CoverageGap(
        category="A09 Security Logging & Alerting Failures",
        status="NOT_TESTED",
        reason="Requires reviewing the logging and alerting pipeline. "
               "Cannot be assessed from outside the application.",
        recommendation="Review logging configuration manually and verify "
                       "that security events (failed logins, authorization "
                       "failures, injection attempts) are logged and alerted.",
    ))

    # A03 is always partial without SCA
    gaps.append(CoverageGap(
        category="A03 Software Supply Chain Failures",
        status="PARTIAL",
        reason="Build-system and distribution-infrastructure compromise is "
               "out of scope for runtime scanning. Only version fingerprinting "
               "and dependency review (when source is supplied) are covered.",
        recommendation="Pair with a dedicated SCA tool (e.g. Snyk, Dependabot, "
                       "Trivy) plus build-provenance controls (SLSA, Sigstore).",
    ))

    # A06 is always partial
    gaps.append(CoverageGap(
        category="A06 Insecure Design",
        status="PARTIAL",
        reason="Business-logic abuse is found where reachable, but design intent "
               "requires human threat modelling. Automated scanning cannot assess "
               "whether the system's fundamental design is secure.",
        recommendation="Conduct a manual threat model review (STRIDE, PASTA) "
                       "alongside automated testing.",
    ))

    # A10 is partial without deep source review
    gaps.append(CoverageGap(
        category="A10 Mishandling of Exceptional Conditions",
        status="PARTIAL",
        reason="Agents probe error handling and fail-open behavior externally, "
               "but exhaustive coverage of internal error paths needs source review.",
        recommendation="Review exception handlers in source code, especially around "
                       "security-critical operations (auth, payment, data access).",
    ))

    # Conditional gaps based on what was available
    if not has_live_target:
        runtime_reason = (
            "An API contract was analyzed, but no running implementation was available for behavior or exploit validation."
            if has_api_spec else
            "No running application instance was available. Findings are based on static analysis only and could not be exploit-validated."
        )
        gaps.append(CoverageGap(
            category="Runtime Exploit Validation",
            status="NOT_TESTED",
            reason=runtime_reason,
            recommendation="Deploy a staging instance and re-scan with both source "
                           "and URL targets for exploit-validated findings.",
        ))

    if not has_multiple_accounts:
        gaps.append(CoverageGap(
            category="A01 Cross-Tenant Authorization (BOLA/IDOR)",
            status="PARTIAL",
            reason="Cross-tenant and privilege-escalation bugs can only be proven "
                   "when the agent can attempt cross-account access. No second "
                   "account was provided.",
            recommendation="Provide two test accounts in different tenants plus "
                           "an admin account for comprehensive A01 testing.",
        ))

    if not has_source_code:
        gaps.append(CoverageGap(
            category="White-Box Code Analysis",
            status="NOT_TESTED",
            reason=(
                "An API contract was available, but application source code was not supplied."
                if has_api_spec else "No source code was available. The scan was black-box only."
            ),
            recommendation="Provide source code access for white-box depth, especially "
                           "for authorization logic and business-rule validation.",
        ))

    return gaps
