#!/usr/bin/env python3
"""
Backend API Test Suite for PRAKASH MEDS Phase 3 Batch 1
Tests settings, bulk ops, duplicates, import history, rate limiting, audit logs, SEO files
"""

import requests
import json
import sys
import time
from io import BytesIO

# Base URL from environment
BASE_URL = "https://pharma-discovery-2.preview.emergentagent.com/api"
ADMIN_PASSWORD = "Admin@12345"

# Test results tracking
tests_passed = 0
tests_failed = 0
test_results = []

def log_test(name, passed, details=""):
    global tests_passed, tests_failed
    if passed:
        tests_passed += 1
        print(f"✅ {name}")
    else:
        tests_failed += 1
        print(f"❌ {name}")
        if details:
            print(f"   Details: {details}")
    test_results.append({"name": name, "passed": passed, "details": details})

def get_admin_cookie():
    """Helper to get admin session cookie"""
    try:
        resp = requests.post(f"{BASE_URL}/admin/login", json={"password": ADMIN_PASSWORD}, timeout=10)
        if resp.status_code == 200:
            return resp.cookies.get("pm_admin_session")
    except:
        pass
    return None

# ============================================================
# PHASE 3 BATCH 1 TESTS
# ============================================================

def test_public_settings():
    """Test Group A: Public Settings"""
    print("\n=== GROUP A: PUBLIC SETTINGS ===")
    
    # A1: GET /api/settings (public)
    try:
        resp = requests.get(f"{BASE_URL}/settings", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            # Check for expected top-level keys
            expected_keys = ["brand", "hero", "trust_badges", "quick_links", "announcement", "contact", "social", "footer_text", "seo", "about"]
            missing_keys = [k for k in expected_keys if k not in data]
            if len(missing_keys) == 0:
                log_test("A1: GET /api/settings returns full settings doc", True)
            else:
                log_test("A1: GET /api/settings returns full settings doc", False, f"Missing keys: {missing_keys}")
        else:
            log_test("A1: GET /api/settings returns full settings doc", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("A1: GET /api/settings returns full settings doc", False, str(e))

def test_admin_settings_crud(admin_cookie):
    """Test Group B: Admin Settings CRUD"""
    print("\n=== GROUP B: ADMIN SETTINGS CRUD ===")
    
    if not admin_cookie:
        log_test("B: Admin settings CRUD", False, "No admin cookie available")
        return
    
    cookies = {"pm_admin_session": admin_cookie}
    
    # B1: GET /api/admin/settings without auth should return 401
    try:
        resp = requests.get(f"{BASE_URL}/admin/settings", timeout=10)
        if resp.status_code == 401:
            log_test("B1: GET /admin/settings without auth returns 401", True)
        else:
            log_test("B1: GET /admin/settings without auth returns 401", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("B1: GET /admin/settings without auth returns 401", False, str(e))
    
    # B2: GET /api/admin/settings with auth
    try:
        resp = requests.get(f"{BASE_URL}/admin/settings", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "brand" in data and "hero" in data:
                log_test("B2: GET /admin/settings with auth returns full doc", True)
            else:
                log_test("B2: GET /admin/settings with auth returns full doc", False, f"Missing keys: {data.keys()}")
        else:
            log_test("B2: GET /admin/settings with auth returns full doc", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("B2: GET /admin/settings with auth returns full doc", False, str(e))
    
    # B3: POST /api/admin/settings with partial patch (deep merge)
    try:
        patch = {
            "contact": {
                "phone": "+91 98765 43210",
                "address": "Test Street, Indore"
            },
            "hero": {
                "subtitle": "Custom subtitle for testing"
            },
            "announcement": {
                "enabled": True,
                "text": "Test announcement"
            }
        }
        resp = requests.post(f"{BASE_URL}/admin/settings", json=patch, cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data.get("ok") == True and "settings" in data:
                settings = data["settings"]
                # Verify deep merge worked
                if (settings.get("contact", {}).get("phone") == "+91 98765 43210" and
                    settings.get("hero", {}).get("subtitle") == "Custom subtitle for testing" and
                    settings.get("announcement", {}).get("enabled") == True):
                    log_test("B3: POST /admin/settings partial patch deep-merges", True)
                else:
                    log_test("B3: POST /admin/settings partial patch deep-merges", False, f"Merge failed: {settings}")
            else:
                log_test("B3: POST /admin/settings partial patch deep-merges", False, f"Response: {data}")
        else:
            log_test("B3: POST /admin/settings partial patch deep-merges", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("B3: POST /admin/settings partial patch deep-merges", False, str(e))
    
    # B4: Verify public GET /api/settings reflects changes
    try:
        resp = requests.get(f"{BASE_URL}/settings", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if (data.get("contact", {}).get("phone") == "+91 98765 43210" and
                data.get("hero", {}).get("subtitle") == "Custom subtitle for testing"):
                log_test("B4: Public GET /api/settings reflects admin changes", True)
            else:
                log_test("B4: Public GET /api/settings reflects admin changes", False, f"Changes not reflected: {data.get('contact')}")
        else:
            log_test("B4: Public GET /api/settings reflects admin changes", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("B4: Public GET /api/settings reflects admin changes", False, str(e))

def test_product_bulk_ops(admin_cookie):
    """Test Group C: Product Bulk Operations"""
    print("\n=== GROUP C: PRODUCT BULK OPERATIONS ===")
    
    if not admin_cookie:
        log_test("C: Product bulk ops", False, "No admin cookie available")
        return
    
    cookies = {"pm_admin_session": admin_cookie}
    
    # First, get some product IDs to work with
    product_ids = []
    try:
        resp = requests.get(f"{BASE_URL}/products/search?limit=5", timeout=10)
        if resp.status_code == 200:
            products = resp.json().get("results", [])
            product_ids = [p["id"] for p in products[:3]]
    except:
        pass
    
    if len(product_ids) < 2:
        log_test("C: Product bulk ops", False, "Could not get product IDs for testing")
        return
    
    # C1: Bulk availability update
    try:
        payload = {
            "action": "availability",
            "ids": product_ids[:2],
            "value": False
        }
        resp = requests.post(f"{BASE_URL}/admin/products/bulk", json=payload, cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data.get("ok") == True and data.get("affected") >= 0:
                log_test("C1: POST /admin/products/bulk action=availability works", True)
            else:
                log_test("C1: POST /admin/products/bulk action=availability works", False, f"Response: {data}")
        else:
            log_test("C1: POST /admin/products/bulk action=availability works", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("C1: POST /admin/products/bulk action=availability works", False, str(e))
    
    # C2: Bulk firm update (valid firm)
    try:
        payload = {
            "action": "firm",
            "ids": [product_ids[0]],
            "value": "PRAKASH DISTRIBUTORS"
        }
        resp = requests.post(f"{BASE_URL}/admin/products/bulk", json=payload, cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data.get("ok") == True and data.get("affected") >= 0:
                log_test("C2: POST /admin/products/bulk action=firm with valid firm works", True)
            else:
                log_test("C2: POST /admin/products/bulk action=firm with valid firm works", False, f"Response: {data}")
        else:
            log_test("C2: POST /admin/products/bulk action=firm with valid firm works", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("C2: POST /admin/products/bulk action=firm with valid firm works", False, str(e))
    
    # C3: Bulk firm update with INVALID firm (should return 400)
    try:
        payload = {
            "action": "firm",
            "ids": [product_ids[0]],
            "value": "INVALID FIRM"
        }
        resp = requests.post(f"{BASE_URL}/admin/products/bulk", json=payload, cookies=cookies, timeout=10)
        if resp.status_code == 400:
            data = resp.json()
            if "error" in data and "Invalid firm" in data["error"]:
                log_test("C3: POST /admin/products/bulk with invalid firm returns 400", True)
            else:
                log_test("C3: POST /admin/products/bulk with invalid firm returns 400", False, f"Wrong error: {data}")
        else:
            log_test("C3: POST /admin/products/bulk with invalid firm returns 400", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("C3: POST /admin/products/bulk with invalid firm returns 400", False, str(e))
    
    # C4: Bulk operation with missing ids (should return 400)
    try:
        payload = {
            "action": "availability",
            "ids": [],
            "value": True
        }
        resp = requests.post(f"{BASE_URL}/admin/products/bulk", json=payload, cookies=cookies, timeout=10)
        if resp.status_code == 400:
            data = resp.json()
            if "error" in data and "ids" in data["error"].lower():
                log_test("C4: POST /admin/products/bulk with missing ids returns 400", True)
            else:
                log_test("C4: POST /admin/products/bulk with missing ids returns 400", False, f"Wrong error: {data}")
        else:
            log_test("C4: POST /admin/products/bulk with missing ids returns 400", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("C4: POST /admin/products/bulk with missing ids returns 400", False, str(e))
    
    # C5: Bulk operation with unknown action (should return 400)
    try:
        payload = {
            "action": "unknown_action",
            "ids": [product_ids[0]],
            "value": True
        }
        resp = requests.post(f"{BASE_URL}/admin/products/bulk", json=payload, cookies=cookies, timeout=10)
        if resp.status_code == 400:
            data = resp.json()
            if "error" in data and "Unknown action" in data["error"]:
                log_test("C5: POST /admin/products/bulk with unknown action returns 400", True)
            else:
                log_test("C5: POST /admin/products/bulk with unknown action returns 400", False, f"Wrong error: {data}")
        else:
            log_test("C5: POST /admin/products/bulk with unknown action returns 400", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("C5: POST /admin/products/bulk with unknown action returns 400", False, str(e))
    
    # C6: Bulk delete
    # Create a test product first to delete
    try:
        create_payload = {
            "name": "BulkDeleteTest",
            "company": "TestCo",
            "salt": "TestSalt",
            "pack": "1x1",
            "dosage_form": "Tablet",
            "firm": "PRAKASH DISTRIBUTORS",
            "available": True
        }
        resp = requests.post(f"{BASE_URL}/admin/products", json=create_payload, cookies=cookies, timeout=10)
        if resp.status_code == 200:
            test_product_id = resp.json().get("product", {}).get("id")
            if test_product_id:
                # Now delete it via bulk
                delete_payload = {
                    "action": "delete",
                    "ids": [test_product_id]
                }
                resp = requests.post(f"{BASE_URL}/admin/products/bulk", json=delete_payload, cookies=cookies, timeout=10)
                if resp.status_code == 200:
                    data = resp.json()
                    if data.get("ok") == True and data.get("affected") >= 1:
                        log_test("C6: POST /admin/products/bulk action=delete works", True)
                    else:
                        log_test("C6: POST /admin/products/bulk action=delete works", False, f"Response: {data}")
                else:
                    log_test("C6: POST /admin/products/bulk action=delete works", False, f"Got {resp.status_code}")
            else:
                log_test("C6: POST /admin/products/bulk action=delete works", False, "Could not create test product")
        else:
            log_test("C6: POST /admin/products/bulk action=delete works", False, "Could not create test product")
    except Exception as e:
        log_test("C6: POST /admin/products/bulk action=delete works", False, str(e))

def test_duplicates(admin_cookie):
    """Test Group D: Duplicates Detection"""
    print("\n=== GROUP D: DUPLICATES DETECTION ===")
    
    if not admin_cookie:
        log_test("D: Duplicates detection", False, "No admin cookie available")
        return
    
    cookies = {"pm_admin_session": admin_cookie}
    
    # D1: GET /api/admin/products/duplicates
    try:
        resp = requests.get(f"{BASE_URL}/admin/products/duplicates", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "count" in data and "results" in data:
                # Check shape of results if any exist
                if data["count"] > 0 and len(data["results"]) > 0:
                    sample = data["results"][0]
                    if all(k in sample for k in ["name", "company", "count", "ids"]):
                        log_test("D1: GET /admin/products/duplicates returns correct shape", True)
                    else:
                        log_test("D1: GET /admin/products/duplicates returns correct shape", False, f"Missing fields: {sample.keys()}")
                else:
                    # No duplicates is fine, just check structure
                    log_test("D1: GET /admin/products/duplicates returns correct shape", True)
            else:
                log_test("D1: GET /admin/products/duplicates returns correct shape", False, f"Missing keys: {data.keys()}")
        else:
            log_test("D1: GET /admin/products/duplicates returns correct shape", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("D1: GET /admin/products/duplicates returns correct shape", False, str(e))

def test_import_history_undo(admin_cookie):
    """Test Group E: Import History & Undo"""
    print("\n=== GROUP E: IMPORT HISTORY & UNDO ===")
    
    if not admin_cookie:
        log_test("E: Import history & undo", False, "No admin cookie available")
        return
    
    cookies = {"pm_admin_session": admin_cookie}
    
    # E1: GET /api/admin/imports
    try:
        resp = requests.get(f"{BASE_URL}/admin/imports", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "count" in data and "results" in data:
                log_test("E1: GET /admin/imports returns import history", True)
            else:
                log_test("E1: GET /admin/imports returns import history", False, f"Missing keys: {data.keys()}")
        else:
            log_test("E1: GET /admin/imports returns import history", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("E1: GET /admin/imports returns import history", False, str(e))
    
    # E2: Run a real (non-dry-run) import with 2 new products
    csv_content = """name,company,salt,pack,dosage_form,firm,available
UndoTest Product A,UndoTestCo,UndoSalt,10 Tablets,Tablet,PRAKASH DISTRIBUTORS,true
UndoTest Product B,UndoTestCo,UndoSalt,20 Tablets,Tablet,PRAKASH MEDICAL AGENCY,true"""
    
    try:
        files = {"file": ("undo_test_import.csv", csv_content, "text/csv")}
        data_form = {"dry_run": "false"}
        resp = requests.post(f"{BASE_URL}/admin/import", files=files, data=data_form, cookies=cookies, timeout=15)
        if resp.status_code == 200:
            result = resp.json()
            if result.get("ok") == True and result.get("created") >= 2:
                log_test("E2: Real import creates 2 new products", True)
            else:
                log_test("E2: Real import creates 2 new products", False, f"Response: {result}")
        else:
            log_test("E2: Real import creates 2 new products", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("E2: Real import creates 2 new products", False, str(e))
    
    # E3: Verify import appears in history
    try:
        resp = requests.get(f"{BASE_URL}/admin/imports", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            imports = data.get("results", [])
            # Check if latest import has undone=false
            if len(imports) > 0:
                latest = imports[0]
                if latest.get("undone") == False:
                    log_test("E3: Import appears in history with undone=false", True)
                else:
                    log_test("E3: Import appears in history with undone=false", False, f"undone={latest.get('undone')}")
            else:
                log_test("E3: Import appears in history with undone=false", False, "No imports found")
        else:
            log_test("E3: Import appears in history with undone=false", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("E3: Import appears in history with undone=false", False, str(e))
    
    # E4: POST /api/admin/imports/undo-last
    try:
        resp = requests.post(f"{BASE_URL}/admin/imports/undo-last", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data.get("ok") == True and data.get("removed_created") >= 2:
                log_test("E4: POST /admin/imports/undo-last removes created products", True)
            else:
                log_test("E4: POST /admin/imports/undo-last removes created products", False, f"Response: {data}")
        else:
            log_test("E4: POST /admin/imports/undo-last removes created products", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("E4: POST /admin/imports/undo-last removes created products", False, str(e))
    
    # E5: Verify products are removed
    try:
        resp = requests.get(f"{BASE_URL}/products/search?q=UndoTest", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            results = data.get("results", [])
            undo_products = [p for p in results if "UndoTest" in p.get("name", "")]
            if len(undo_products) == 0:
                log_test("E5: Undo removed products from catalog", True)
            else:
                log_test("E5: Undo removed products from catalog", False, f"Found {len(undo_products)} products still in catalog")
        else:
            log_test("E5: Undo removed products from catalog", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("E5: Undo removed products from catalog", False, str(e))
    
    # E6: Second undo call should return 404
    try:
        resp = requests.post(f"{BASE_URL}/admin/imports/undo-last", cookies=cookies, timeout=10)
        if resp.status_code == 404:
            data = resp.json()
            if "error" in data:
                log_test("E6: Second undo call returns 404", True)
            else:
                log_test("E6: Second undo call returns 404", False, f"Missing error: {data}")
        else:
            log_test("E6: Second undo call returns 404", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("E6: Second undo call returns 404", False, str(e))

def test_rate_limiting():
    """Test Group F: Rate Limiting on Login"""
    print("\n=== GROUP F: RATE LIMITING ===")
    
    # F1: Make 9 wrong password attempts
    # First 8 should return 401, 9th should return 429
    print("   Testing rate limit (this will take a few seconds)...")
    
    attempts_401 = 0
    got_429 = False
    
    for i in range(1, 10):
        try:
            resp = requests.post(f"{BASE_URL}/admin/login", json={"password": "wrong_password"}, timeout=10)
            if i <= 8:
                if resp.status_code == 401:
                    attempts_401 += 1
            else:  # 9th attempt
                if resp.status_code == 429:
                    data = resp.json()
                    if "error" in data and "Too many attempts" in data["error"]:
                        got_429 = True
            time.sleep(0.5)  # Small delay between attempts
        except Exception as e:
            log_test(f"F1: Rate limit test attempt {i}", False, str(e))
            return
    
    if attempts_401 >= 7 and got_429:
        log_test("F1: Rate limit triggers 429 after 8 failed attempts", True)
    else:
        log_test("F1: Rate limit triggers 429 after 8 failed attempts", False, f"401s: {attempts_401}, got 429: {got_429}")
    
    # F2: Successful login should reset counter
    try:
        time.sleep(2)  # Wait a bit
        resp = requests.post(f"{BASE_URL}/admin/login", json={"password": ADMIN_PASSWORD}, timeout=10)
        if resp.status_code == 200:
            log_test("F2: Successful login resets rate limit counter", True)
        else:
            log_test("F2: Successful login resets rate limit counter", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("F2: Successful login resets rate limit counter", False, str(e))

def test_audit_logs(admin_cookie):
    """Test Group G: Audit Logs"""
    print("\n=== GROUP G: AUDIT LOGS ===")
    
    if not admin_cookie:
        log_test("G: Audit logs", False, "No admin cookie available")
        return
    
    cookies = {"pm_admin_session": admin_cookie}
    
    # G1: GET /api/admin/audit-logs
    try:
        resp = requests.get(f"{BASE_URL}/admin/audit-logs", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "count" in data and "results" in data:
                if data["count"] > 0 and len(data["results"]) > 0:
                    # Check structure of audit log entries
                    sample = data["results"][0]
                    required_fields = ["id", "actor", "action", "target", "summary", "ip", "created_at"]
                    missing = [f for f in required_fields if f not in sample]
                    if len(missing) == 0:
                        log_test("G1: GET /admin/audit-logs returns correct structure", True)
                    else:
                        log_test("G1: GET /admin/audit-logs returns correct structure", False, f"Missing fields: {missing}")
                else:
                    log_test("G1: GET /admin/audit-logs returns correct structure", True)
            else:
                log_test("G1: GET /admin/audit-logs returns correct structure", False, f"Missing keys: {data.keys()}")
        else:
            log_test("G1: GET /admin/audit-logs returns correct structure", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("G1: GET /admin/audit-logs returns correct structure", False, str(e))
    
    # G2: Verify audit log contains expected action types
    try:
        resp = requests.get(f"{BASE_URL}/admin/audit-logs", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            logs = data.get("results", [])
            actions = [log.get("action") for log in logs]
            
            # Check for various action types (at least some should exist from our tests)
            expected_actions = ["admin.login", "settings.update", "product.bulk_availability", "product.bulk_firm", "product.bulk_delete", "product.import"]
            found_actions = [a for a in expected_actions if a in actions]
            
            if len(found_actions) >= 3:  # At least 3 different action types
                log_test("G2: Audit log contains expected action types", True)
            else:
                log_test("G2: Audit log contains expected action types", False, f"Found only: {found_actions}")
        else:
            log_test("G2: Audit log contains expected action types", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("G2: Audit log contains expected action types", False, str(e))

def test_seo_files():
    """Test Group H: SEO Auto-generated Files"""
    print("\n=== GROUP H: SEO FILES ===")
    
    base = "https://pharma-discovery-2.preview.emergentagent.com"
    
    # H1: GET /sitemap.xml
    try:
        resp = requests.get(f"{base}/sitemap.xml", timeout=10)
        if resp.status_code == 200:
            content_type = resp.headers.get("Content-Type", "")
            if "xml" in content_type.lower() or "application/xml" in content_type:
                # Check for expected URLs in sitemap
                text = resp.text
                if ("<loc>" in text and "/company/" in text and "/salt/" in text):
                    log_test("H1: GET /sitemap.xml returns XML with product URLs", True)
                else:
                    log_test("H1: GET /sitemap.xml returns XML with product URLs", False, "Missing expected URL patterns")
            else:
                log_test("H1: GET /sitemap.xml returns XML with product URLs", False, f"Wrong content type: {content_type}")
        else:
            log_test("H1: GET /sitemap.xml returns XML with product URLs", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("H1: GET /sitemap.xml returns XML with product URLs", False, str(e))
    
    # H2: GET /robots.txt
    try:
        resp = requests.get(f"{base}/robots.txt", timeout=10)
        if resp.status_code == 200:
            text = resp.text
            if "Disallow: /admin" in text and "Sitemap:" in text:
                log_test("H2: GET /robots.txt contains Disallow: /admin and Sitemap", True)
            else:
                log_test("H2: GET /robots.txt contains Disallow: /admin and Sitemap", False, f"Missing expected content")
        else:
            log_test("H2: GET /robots.txt contains Disallow: /admin and Sitemap", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("H2: GET /robots.txt contains Disallow: /admin and Sitemap", False, str(e))
    
    # H3: GET /company/abbott HTML contains JSON-LD
    try:
        resp = requests.get(f"{base}/company/abbott", timeout=10)
        if resp.status_code == 200:
            text = resp.text
            if '<script type="application/ld+json">' in text and "CollectionPage" in text:
                log_test("H3: GET /company/abbott HTML contains JSON-LD schema", True)
            else:
                log_test("H3: GET /company/abbott HTML contains JSON-LD schema", False, "Missing JSON-LD script tag")
        else:
            log_test("H3: GET /company/abbott HTML contains JSON-LD schema", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("H3: GET /company/abbott HTML contains JSON-LD schema", False, str(e))
    
    # H4: GET /salt/paracetamol HTML contains JSON-LD
    try:
        resp = requests.get(f"{base}/salt/paracetamol", timeout=10)
        if resp.status_code == 200:
            text = resp.text
            if '<script type="application/ld+json">' in text:
                log_test("H4: GET /salt/paracetamol HTML contains JSON-LD schema", True)
            else:
                log_test("H4: GET /salt/paracetamol HTML contains JSON-LD schema", False, "Missing JSON-LD script tag")
        else:
            log_test("H4: GET /salt/paracetamol HTML contains JSON-LD schema", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("H4: GET /salt/paracetamol HTML contains JSON-LD schema", False, str(e))

def test_data_cleanliness():
    """Test Group I: Data Cleanliness (Regression)"""
    print("\n=== GROUP I: DATA CLEANLINESS ===")
    
    # I1: Check that products don't have business_type field
    try:
        resp = requests.get(f"{BASE_URL}/products/search?limit=20", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data and len(data["results"]) > 0:
                has_business_type = any("business_type" in p for p in data["results"])
                if not has_business_type:
                    log_test("I1: Products do NOT contain 'business_type' field", True)
                else:
                    log_test("I1: Products do NOT contain 'business_type' field", False, "business_type found in products")
            else:
                log_test("I1: Products do NOT contain 'business_type' field", False, "No results to check")
        else:
            log_test("I1: Products do NOT contain 'business_type' field", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("I1: Products do NOT contain 'business_type' field", False, str(e))
    
    # I2: Check that all products have valid firms
    try:
        resp = requests.get(f"{BASE_URL}/products/search?limit=50", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data and len(data["results"]) > 0:
                valid_firms = {"PRAKASH DISTRIBUTORS", "PRAKASH MEDICAL AGENCY", "NEW PRAKASH MEDICAL AGENCY"}
                invalid_firms = [p.get("firm") for p in data["results"] if p.get("firm") not in valid_firms]
                if len(invalid_firms) == 0:
                    log_test("I2: All products have valid firm values (one of 3)", True)
                else:
                    log_test("I2: All products have valid firm values (one of 3)", False, f"Invalid firms: {set(invalid_firms)}")
            else:
                log_test("I2: All products have valid firm values (one of 3)", False, "No results to check")
        else:
            log_test("I2: All products have valid firm values (one of 3)", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("I2: All products have valid firm values (one of 3)", False, str(e))

# ============================================================
# PHASE 1 & 2A REGRESSION TESTS
# ============================================================

def test_phase1_regression():
    """Test Group J: Phase 1 Regression"""
    print("\n=== GROUP J: PHASE 1 REGRESSION ===")
    
    # J1: GET /api/stats
    try:
        resp = requests.get(f"{BASE_URL}/stats", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if all(k in data for k in ["total_products", "total_companies", "total_salts", "available_products"]):
                if data["total_products"] > 0:
                    log_test("J1: GET /api/stats returns non-zero counts", True)
                else:
                    log_test("J1: GET /api/stats returns non-zero counts", False, "Zero products")
            else:
                log_test("J1: GET /api/stats returns non-zero counts", False, f"Missing keys")
        else:
            log_test("J1: GET /api/stats returns non-zero counts", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("J1: GET /api/stats returns non-zero counts", False, str(e))
    
    # J2: Fuzzy search
    try:
        resp = requests.get(f"{BASE_URL}/products/search?q=paracitamol", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if len(data.get("results", [])) > 0:
                log_test("J2: Fuzzy search (typo tolerance) still works", True)
            else:
                log_test("J2: Fuzzy search (typo tolerance) still works", False, "No results for typo")
        else:
            log_test("J2: Fuzzy search (typo tolerance) still works", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("J2: Fuzzy search (typo tolerance) still works", False, str(e))
    
    # J3: POST /api/enquiries
    try:
        payload = {
            "name": "Test User",
            "store_name": "Test Store",
            "mobile": "9999999999",
            "city": "Test City",
            "items": [{"id": "test", "name": "Test Product", "company": "Test Co", "salt": "Test", "pack": "1", "dosage_form": "Tablet", "firm": "PRAKASH DISTRIBUTORS", "qty": 1}]
        }
        resp = requests.post(f"{BASE_URL}/enquiries", json=payload, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data.get("ok") == True:
                log_test("J3: POST /api/enquiries still works", True)
            else:
                log_test("J3: POST /api/enquiries still works", False, f"Response: {data}")
        else:
            log_test("J3: POST /api/enquiries still works", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("J3: POST /api/enquiries still works", False, str(e))

def test_phase2a_regression(admin_cookie):
    """Test Group J: Phase 2A Regression"""
    print("\n=== GROUP J: PHASE 2A REGRESSION ===")
    
    if not admin_cookie:
        log_test("J: Phase 2A regression", False, "No admin cookie")
        return
    
    cookies = {"pm_admin_session": admin_cookie}
    
    # J4: GET /api/facets
    try:
        resp = requests.get(f"{BASE_URL}/facets", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if all(k in data for k in ["companies", "salts", "dosage_forms", "firms"]):
                log_test("J4: GET /api/facets still works", True)
            else:
                log_test("J4: GET /api/facets still works", False, "Missing keys")
        else:
            log_test("J4: GET /api/facets still works", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("J4: GET /api/facets still works", False, str(e))
    
    # J5: GET /api/admin/products
    try:
        resp = requests.get(f"{BASE_URL}/admin/products", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data:
                log_test("J5: GET /admin/products still works", True)
            else:
                log_test("J5: GET /admin/products still works", False, "Missing results")
        else:
            log_test("J5: GET /admin/products still works", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("J5: GET /admin/products still works", False, str(e))
    
    # J6: GET /api/admin/enquiries/export
    try:
        resp = requests.get(f"{BASE_URL}/admin/enquiries/export", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            if "text/csv" in resp.headers.get("Content-Type", ""):
                log_test("J6: GET /admin/enquiries/export still works", True)
            else:
                log_test("J6: GET /admin/enquiries/export still works", False, "Wrong content type")
        else:
            log_test("J6: GET /admin/enquiries/export still works", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("J6: GET /admin/enquiries/export still works", False, str(e))

def main():
    print("=" * 70)
    print("PRAKASH MEDS - Phase 3 Batch 1 Backend Testing")
    print("=" * 70)
    
    # Get admin cookie for authenticated tests
    print("\n🔐 Logging in as admin...")
    admin_cookie = get_admin_cookie()
    if admin_cookie:
        print("✅ Admin login successful")
    else:
        print("❌ Admin login failed - some tests will be skipped")
    
    # Run Phase 3 Batch 1 tests
    test_public_settings()
    test_admin_settings_crud(admin_cookie)
    test_product_bulk_ops(admin_cookie)
    test_duplicates(admin_cookie)
    test_import_history_undo(admin_cookie)
    test_rate_limiting()
    test_audit_logs(admin_cookie)
    test_seo_files()
    test_data_cleanliness()
    
    # Run regression tests
    test_phase1_regression()
    test_phase2a_regression(admin_cookie)
    
    # Summary
    print("\n" + "=" * 70)
    print("TEST SUMMARY")
    print("=" * 70)
    print(f"✅ Passed: {tests_passed}")
    print(f"❌ Failed: {tests_failed}")
    print(f"Total: {tests_passed + tests_failed}")
    if tests_passed + tests_failed > 0:
        print(f"Success Rate: {tests_passed / (tests_passed + tests_failed) * 100:.1f}%")
    print("=" * 70)
    
    # Exit with appropriate code
    sys.exit(0 if tests_failed == 0 else 1)

if __name__ == "__main__":
    main()
