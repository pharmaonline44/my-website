#!/usr/bin/env python3
"""
Backend API Test Suite for PRAKASH MEDS Phase 2A
Tests admin auth, facets, filters, CRUD, bulk import, and enquiries
"""

import requests
import json
import sys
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

def test_admin_auth():
    """Test Group A: Admin Authentication"""
    print("\n=== GROUP A: ADMIN AUTHENTICATION ===")
    
    # A1: Wrong password should return 401
    try:
        resp = requests.post(f"{BASE_URL}/admin/login", json={"password": "wrong"}, timeout=10)
        if resp.status_code == 401 and "error" in resp.json() and "Invalid password" in resp.json()["error"]:
            log_test("A1: Login with wrong password returns 401", True)
        else:
            log_test("A1: Login with wrong password returns 401", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("A1: Login with wrong password returns 401", False, str(e))
    
    # A2: Correct password should return 200 + cookie
    admin_cookie = None
    try:
        resp = requests.post(f"{BASE_URL}/admin/login", json={"password": ADMIN_PASSWORD}, timeout=10)
        if resp.status_code == 200 and resp.json().get("ok") == True:
            # Check for cookie
            if "pm_admin_session" in resp.cookies:
                admin_cookie = resp.cookies["pm_admin_session"]
                log_test("A2: Login with correct password returns 200 + cookie", True)
            else:
                log_test("A2: Login with correct password returns 200 + cookie", False, "No pm_admin_session cookie found")
        else:
            log_test("A2: Login with correct password returns 200 + cookie", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("A2: Login with correct password returns 200 + cookie", False, str(e))
        return None
    
    # A3: GET /admin/me without cookie should return {authed: false}
    try:
        resp = requests.get(f"{BASE_URL}/admin/me", timeout=10)
        if resp.status_code == 200 and resp.json().get("authed") == False:
            log_test("A3: GET /admin/me without cookie returns {authed:false}", True)
        else:
            log_test("A3: GET /admin/me without cookie returns {authed:false}", False, f"Got {resp.status_code}: {resp.json()}")
    except Exception as e:
        log_test("A3: GET /admin/me without cookie returns {authed:false}", False, str(e))
    
    # A4: GET /admin/me with valid cookie should return {authed: true}
    try:
        resp = requests.get(f"{BASE_URL}/admin/me", cookies={"pm_admin_session": admin_cookie}, timeout=10)
        if resp.status_code == 200 and resp.json().get("authed") == True:
            log_test("A4: GET /admin/me with cookie returns {authed:true}", True)
        else:
            log_test("A4: GET /admin/me with cookie returns {authed:true}", False, f"Got {resp.status_code}: {resp.json()}")
    except Exception as e:
        log_test("A4: GET /admin/me with cookie returns {authed:true}", False, str(e))
    
    # A5: GET /admin/products without cookie should return 401
    try:
        resp = requests.get(f"{BASE_URL}/admin/products", timeout=10)
        if resp.status_code == 401:
            log_test("A5: GET /admin/products without cookie returns 401", True)
        else:
            log_test("A5: GET /admin/products without cookie returns 401", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("A5: GET /admin/products without cookie returns 401", False, str(e))
    
    # A6: POST /admin/logout with cookie should clear cookie
    try:
        resp = requests.post(f"{BASE_URL}/admin/logout", cookies={"pm_admin_session": admin_cookie}, timeout=10)
        if resp.status_code == 200 and resp.json().get("ok") == True:
            log_test("A6: POST /admin/logout returns 200", True)
        else:
            log_test("A6: POST /admin/logout returns 200", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("A6: POST /admin/logout returns 200", False, str(e))
    
    # A7: After logout, /admin/me should return {authed: false}
    try:
        resp = requests.get(f"{BASE_URL}/admin/me", cookies={"pm_admin_session": admin_cookie}, timeout=10)
        if resp.status_code == 200 and resp.json().get("authed") == False:
            log_test("A7: After logout, /admin/me returns {authed:false}", True)
        else:
            log_test("A7: After logout, /admin/me returns {authed:false}", False, f"Got {resp.status_code}: {resp.json()}")
    except Exception as e:
        log_test("A7: After logout, /admin/me returns {authed:false}", False, str(e))
    
    # Re-login for subsequent tests
    try:
        resp = requests.post(f"{BASE_URL}/admin/login", json={"password": ADMIN_PASSWORD}, timeout=10)
        if resp.status_code == 200:
            admin_cookie = resp.cookies.get("pm_admin_session")
    except:
        pass
    
    return admin_cookie

def test_facets_aggregations():
    """Test Group B: Facets and Aggregations"""
    print("\n=== GROUP B: FACETS & AGGREGATIONS ===")
    
    # B1: GET /api/facets
    try:
        resp = requests.get(f"{BASE_URL}/facets", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if all(k in data for k in ["companies", "salts", "dosage_forms", "firms"]):
                if all(isinstance(data[k], list) and len(data[k]) > 0 for k in ["companies", "salts", "dosage_forms", "firms"]):
                    # Check firms are exactly the 3 expected
                    expected_firms = {"PRAKASH DISTRIBUTORS", "PRAKASH MEDICAL AGENCY", "NEW PRAKASH MEDICAL AGENCY"}
                    actual_firms = set(data["firms"])
                    if actual_firms == expected_firms:
                        log_test("B1: GET /api/facets returns all arrays with correct firms", True)
                    else:
                        log_test("B1: GET /api/facets returns all arrays with correct firms", False, f"Firms mismatch: {actual_firms}")
                else:
                    log_test("B1: GET /api/facets returns all arrays", False, "Some arrays are empty")
            else:
                log_test("B1: GET /api/facets returns all arrays", False, f"Missing keys: {data.keys()}")
        else:
            log_test("B1: GET /api/facets returns all arrays", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("B1: GET /api/facets returns all arrays", False, str(e))
    
    # B2: GET /api/companies
    try:
        resp = requests.get(f"{BASE_URL}/companies", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "count" in data and "results" in data and len(data["results"]) > 0:
                sample = data["results"][0]
                if all(k in sample for k in ["name", "slug", "product_count", "available_count"]):
                    log_test("B2: GET /api/companies returns aggregations", True)
                else:
                    log_test("B2: GET /api/companies returns aggregations", False, f"Missing fields in result: {sample.keys()}")
            else:
                log_test("B2: GET /api/companies returns aggregations", False, "Missing count or results")
        else:
            log_test("B2: GET /api/companies returns aggregations", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("B2: GET /api/companies returns aggregations", False, str(e))
    
    # B3: GET /api/salts
    try:
        resp = requests.get(f"{BASE_URL}/salts", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "count" in data and "results" in data and len(data["results"]) > 0:
                sample = data["results"][0]
                if all(k in sample for k in ["name", "slug", "product_count", "available_count"]):
                    log_test("B3: GET /api/salts returns aggregations", True)
                else:
                    log_test("B3: GET /api/salts returns aggregations", False, f"Missing fields: {sample.keys()}")
            else:
                log_test("B3: GET /api/salts returns aggregations", False, "Missing count or results")
        else:
            log_test("B3: GET /api/salts returns aggregations", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("B3: GET /api/salts returns aggregations", False, str(e))
    
    # B4: GET /api/company/abbott
    try:
        resp = requests.get(f"{BASE_URL}/company/abbott", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "name" in data and "count" in data and "results" in data:
                if data["count"] >= 1 and len(data["results"]) >= 1:
                    # Check all results have company == Abbott
                    all_abbott = all(p.get("company") == "Abbott" for p in data["results"])
                    if all_abbott:
                        log_test("B4: GET /api/company/abbott filters correctly", True)
                    else:
                        log_test("B4: GET /api/company/abbott filters correctly", False, "Not all results are Abbott")
                else:
                    log_test("B4: GET /api/company/abbott filters correctly", False, "No results found")
            else:
                log_test("B4: GET /api/company/abbott filters correctly", False, f"Missing fields: {data.keys()}")
        else:
            log_test("B4: GET /api/company/abbott filters correctly", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("B4: GET /api/company/abbott filters correctly", False, str(e))
    
    # B5: GET /api/salt/paracetamol
    try:
        resp = requests.get(f"{BASE_URL}/salt/paracetamol", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "name" in data and "count" in data and "results" in data:
                if data["count"] >= 1 and len(data["results"]) >= 1:
                    # Check results contain Paracetamol in salt
                    has_paracetamol = all("Paracetamol" in p.get("salt", "") for p in data["results"])
                    if has_paracetamol:
                        log_test("B5: GET /api/salt/paracetamol filters correctly", True)
                    else:
                        log_test("B5: GET /api/salt/paracetamol filters correctly", False, "Not all results contain Paracetamol")
                else:
                    log_test("B5: GET /api/salt/paracetamol filters correctly", False, "No results found")
            else:
                log_test("B5: GET /api/salt/paracetamol filters correctly", False, f"Missing fields: {data.keys()}")
        else:
            log_test("B5: GET /api/salt/paracetamol filters correctly", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("B5: GET /api/salt/paracetamol filters correctly", False, str(e))
    
    # B6: GET /api/company/does-not-exist
    try:
        resp = requests.get(f"{BASE_URL}/company/does-not-exist", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data.get("name") is None and data.get("count") == 0:
                log_test("B6: GET /api/company/does-not-exist returns null name", True)
            else:
                log_test("B6: GET /api/company/does-not-exist returns null name", False, f"Got {data}")
        else:
            log_test("B6: GET /api/company/does-not-exist returns null name", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("B6: GET /api/company/does-not-exist returns null name", False, str(e))

def test_search_filters():
    """Test Group C: Public Search with Filters"""
    print("\n=== GROUP C: PUBLIC SEARCH WITH FILTERS ===")
    
    # C1: Filter by firm
    try:
        resp = requests.get(f"{BASE_URL}/products/search?firm=PRAKASH%20DISTRIBUTORS", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data and len(data["results"]) > 0:
                all_match = all(p.get("firm") == "PRAKASH DISTRIBUTORS" for p in data["results"])
                if all_match:
                    log_test("C1: Filter by firm=PRAKASH DISTRIBUTORS works", True)
                else:
                    log_test("C1: Filter by firm=PRAKASH DISTRIBUTORS works", False, "Not all results match firm")
            else:
                log_test("C1: Filter by firm=PRAKASH DISTRIBUTORS works", False, "No results")
        else:
            log_test("C1: Filter by firm=PRAKASH DISTRIBUTORS works", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("C1: Filter by firm=PRAKASH DISTRIBUTORS works", False, str(e))
    
    # C2: Filter by company + availability
    try:
        resp = requests.get(f"{BASE_URL}/products/search?company=Abbott&availability=available", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data and len(data["results"]) > 0:
                all_match = all(p.get("company") == "Abbott" and p.get("available") == True for p in data["results"])
                if all_match:
                    log_test("C2: Filter by company=Abbott & availability=available works", True)
                else:
                    log_test("C2: Filter by company=Abbott & availability=available works", False, "Not all results match filters")
            else:
                log_test("C2: Filter by company=Abbott & availability=available works", False, "No results")
        else:
            log_test("C2: Filter by company=Abbott & availability=available works", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("C2: Filter by company=Abbott & availability=available works", False, str(e))
    
    # C3: Sort by A-Z
    try:
        resp = requests.get(f"{BASE_URL}/products/search?sort=az&limit=10", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data and len(data["results"]) > 1:
                names = [p.get("name", "") for p in data["results"]]
                sorted_names = sorted(names)
                if names == sorted_names:
                    log_test("C3: Sort by A-Z works", True)
                else:
                    log_test("C3: Sort by A-Z works", False, f"Not sorted: {names[:5]}")
            else:
                log_test("C3: Sort by A-Z works", False, "Not enough results")
        else:
            log_test("C3: Sort by A-Z works", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("C3: Sort by A-Z works", False, str(e))
    
    # C4: Filter by dosage_form
    try:
        resp = requests.get(f"{BASE_URL}/products/search?dosage_form=Tablet&limit=5", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data and len(data["results"]) > 0:
                all_tablets = all(p.get("dosage_form") == "Tablet" for p in data["results"])
                if all_tablets:
                    log_test("C4: Filter by dosage_form=Tablet works", True)
                else:
                    log_test("C4: Filter by dosage_form=Tablet works", False, "Not all results are Tablets")
            else:
                log_test("C4: Filter by dosage_form=Tablet works", False, "No results")
        else:
            log_test("C4: Filter by dosage_form=Tablet works", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("C4: Filter by dosage_form=Tablet works", False, str(e))

def test_admin_crud(admin_cookie):
    """Test Group D: Admin Products CRUD"""
    print("\n=== GROUP D: ADMIN PRODUCTS CRUD ===")
    
    if not admin_cookie:
        log_test("D: Admin CRUD tests", False, "No admin cookie available")
        return None
    
    cookies = {"pm_admin_session": admin_cookie}
    created_product_id = None
    
    # D1: Create new product
    try:
        payload = {
            "name": "UnitTest X",
            "company": "UT Co",
            "salt": "Salt A",
            "pack": "1x1",
            "dosage_form": "Tablet",
            "firm": "PRAKASH DISTRIBUTORS",
            "available": True
        }
        resp = requests.post(f"{BASE_URL}/admin/products", json=payload, cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data.get("ok") == True and "product" in data:
                product = data["product"]
                if product.get("sku") == "ut-co-unittest-x" and "id" in product:
                    created_product_id = product["id"]
                    log_test("D1: POST /admin/products creates new product", True)
                else:
                    log_test("D1: POST /admin/products creates new product", False, f"SKU or ID missing: {product}")
            else:
                log_test("D1: POST /admin/products creates new product", False, f"Response: {data}")
        else:
            log_test("D1: POST /admin/products creates new product", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("D1: POST /admin/products creates new product", False, str(e))
    
    # D2: Try to create same product again (should get 409)
    try:
        payload = {
            "name": "UnitTest X",
            "company": "UT Co",
            "salt": "Salt A",
            "pack": "1x1",
            "dosage_form": "Tablet",
            "firm": "PRAKASH DISTRIBUTORS",
            "available": True
        }
        resp = requests.post(f"{BASE_URL}/admin/products", json=payload, cookies=cookies, timeout=10)
        if resp.status_code == 409:
            data = resp.json()
            if "error" in data and "SKU" in data["error"]:
                log_test("D2: POST same product returns 409 SKU conflict", True)
            else:
                log_test("D2: POST same product returns 409 SKU conflict", False, f"Wrong error: {data}")
        else:
            log_test("D2: POST same product returns 409 SKU conflict", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("D2: POST same product returns 409 SKU conflict", False, str(e))
    
    # D3: Update product
    if created_product_id:
        try:
            payload = {"available": False, "name": "UnitTest X"}
            resp = requests.put(f"{BASE_URL}/admin/products/{created_product_id}", json=payload, cookies=cookies, timeout=10)
            if resp.status_code == 200:
                data = resp.json()
                if data.get("ok") == True and data.get("product", {}).get("available") == False:
                    log_test("D3: PUT /admin/products/{id} updates product", True)
                else:
                    log_test("D3: PUT /admin/products/{id} updates product", False, f"Available not updated: {data}")
            else:
                log_test("D3: PUT /admin/products/{id} updates product", False, f"Got {resp.status_code}: {resp.text}")
        except Exception as e:
            log_test("D3: PUT /admin/products/{id} updates product", False, str(e))
    else:
        log_test("D3: PUT /admin/products/{id} updates product", False, "No product ID to update")
    
    # D4: GET /admin/products with search
    try:
        resp = requests.get(f"{BASE_URL}/admin/products?q=UnitTest", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data and len(data["results"]) > 0:
                found = any(p.get("name") == "UnitTest X" for p in data["results"])
                if found:
                    log_test("D4: GET /admin/products?q=UnitTest finds product", True)
                else:
                    log_test("D4: GET /admin/products?q=UnitTest finds product", False, "Product not found in results")
            else:
                log_test("D4: GET /admin/products?q=UnitTest finds product", False, "No results")
        else:
            log_test("D4: GET /admin/products?q=UnitTest finds product", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("D4: GET /admin/products?q=UnitTest finds product", False, str(e))
    
    # D5: Delete product
    if created_product_id:
        try:
            resp = requests.delete(f"{BASE_URL}/admin/products/{created_product_id}", cookies=cookies, timeout=10)
            if resp.status_code == 200:
                data = resp.json()
                if data.get("ok") == True and data.get("deleted") == 1:
                    log_test("D5: DELETE /admin/products/{id} deletes product", True)
                else:
                    log_test("D5: DELETE /admin/products/{id} deletes product", False, f"Response: {data}")
            else:
                log_test("D5: DELETE /admin/products/{id} deletes product", False, f"Got {resp.status_code}: {resp.text}")
        except Exception as e:
            log_test("D5: DELETE /admin/products/{id} deletes product", False, str(e))
    else:
        log_test("D5: DELETE /admin/products/{id} deletes product", False, "No product ID to delete")
    
    return created_product_id

def test_bulk_import(admin_cookie):
    """Test Group E: Bulk Import"""
    print("\n=== GROUP E: BULK IMPORT ===")
    
    if not admin_cookie:
        log_test("E: Bulk import tests", False, "No admin cookie available")
        return
    
    cookies = {"pm_admin_session": admin_cookie}
    
    # E1: GET /api/admin/import/template
    try:
        resp = requests.get(f"{BASE_URL}/admin/import/template", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            if resp.headers.get("Content-Type") == "text/csv; charset=utf-8":
                if "name,company,salt" in resp.text:
                    log_test("E1: GET /admin/import/template returns CSV", True)
                else:
                    log_test("E1: GET /admin/import/template returns CSV", False, "Missing expected headers")
            else:
                log_test("E1: GET /admin/import/template returns CSV", False, f"Wrong content type: {resp.headers.get('Content-Type')}")
        else:
            log_test("E1: GET /admin/import/template returns CSV", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("E1: GET /admin/import/template returns CSV", False, str(e))
    
    # E2: Create CSV with 4 rows (2 new, 1 update, 1 error)
    csv_content = """name,company,salt,pack,dosage_form,firm,available
ImportTest A,ImportCo,SaltZ,10 Tablets,Tablet,PRAKASH DISTRIBUTORS,true
ImportTest B,ImportCo,SaltZ,10 Tablets,Tablet,new prakash medical agency,false
,MissingName,X,10,Tablet,,true
Dolo 650,Micro Labs,Paracetamol UPDATED,20 Tablets,Tablet,PRAKASH DISTRIBUTORS,true"""
    
    # E3: Dry run
    try:
        files = {"file": ("test_import.csv", csv_content, "text/csv")}
        data = {"dry_run": "true"}
        resp = requests.post(f"{BASE_URL}/admin/import", files=files, data=data, cookies=cookies, timeout=15)
        if resp.status_code == 200:
            result = resp.json()
            # Expect: created=2, updated=1, skipped=1
            if result.get("created") == 2 and result.get("updated") == 1 and result.get("skipped") == 1:
                if len(result.get("errors", [])) == 1:
                    log_test("E2: POST /admin/import dry_run=true returns correct counts", True)
                else:
                    log_test("E2: POST /admin/import dry_run=true returns correct counts", False, f"Wrong error count: {result}")
            else:
                log_test("E2: POST /admin/import dry_run=true returns correct counts", False, f"Wrong counts: {result}")
        else:
            log_test("E2: POST /admin/import dry_run=true returns correct counts", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("E2: POST /admin/import dry_run=true returns correct counts", False, str(e))
    
    # E4: Actual import
    try:
        files = {"file": ("test_import.csv", csv_content, "text/csv")}
        data = {"dry_run": "false"}
        resp = requests.post(f"{BASE_URL}/admin/import", files=files, data=data, cookies=cookies, timeout=15)
        if resp.status_code == 200:
            result = resp.json()
            if result.get("ok") == True and result.get("dry_run") == False:
                log_test("E3: POST /admin/import dry_run=false applies changes", True)
            else:
                log_test("E3: POST /admin/import dry_run=false applies changes", False, f"Response: {result}")
        else:
            log_test("E3: POST /admin/import dry_run=false applies changes", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("E3: POST /admin/import dry_run=false applies changes", False, str(e))
    
    # E5: Verify Dolo 650 was updated
    try:
        resp = requests.get(f"{BASE_URL}/products/search?q=dolo", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            dolo = next((p for p in data.get("results", []) if "Dolo 650" in p.get("name", "")), None)
            if dolo and "Paracetamol UPDATED" in dolo.get("salt", ""):
                log_test("E4: Dolo 650 salt updated to 'Paracetamol UPDATED'", True)
            else:
                log_test("E4: Dolo 650 salt updated to 'Paracetamol UPDATED'", False, f"Dolo salt: {dolo.get('salt') if dolo else 'Not found'}")
        else:
            log_test("E4: Dolo 650 salt updated to 'Paracetamol UPDATED'", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("E4: Dolo 650 salt updated to 'Paracetamol UPDATED'", False, str(e))
    
    # E6: Verify firm normalization for ImportTest B
    try:
        resp = requests.get(f"{BASE_URL}/products/search?q=ImportTest%20B", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            product = next((p for p in data.get("results", []) if "ImportTest B" in p.get("name", "")), None)
            if product and product.get("firm") == "NEW PRAKASH MEDICAL AGENCY":
                log_test("E5: Firm normalization works (lowercase -> uppercase)", True)
            else:
                log_test("E5: Firm normalization works (lowercase -> uppercase)", False, f"Firm: {product.get('firm') if product else 'Not found'}")
        else:
            log_test("E5: Firm normalization works (lowercase -> uppercase)", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("E5: Firm normalization works (lowercase -> uppercase)", False, str(e))

def test_enquiries_admin(admin_cookie):
    """Test Group F: Enquiries Admin"""
    print("\n=== GROUP F: ENQUIRIES ADMIN ===")
    
    # F1: Create a public enquiry first
    enquiry_id = None
    try:
        payload = {
            "name": "Rajesh Kumar",
            "store_name": "Kumar Medical Store",
            "mobile": "9876543210",
            "city": "Mumbai",
            "gst": "27AAAAA0000A1Z5",
            "remarks": "Urgent requirement",
            "items": [
                {"id": "test-1", "name": "Dolo 650", "company": "Micro Labs", "salt": "Paracetamol", "pack": "15 Tablets", "dosage_form": "Tablet", "firm": "PRAKASH DISTRIBUTORS", "qty": 10}
            ]
        }
        resp = requests.post(f"{BASE_URL}/enquiries", json=payload, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data.get("ok") == True and "id" in data:
                enquiry_id = data["id"]
                log_test("F1: Create public enquiry for testing", True)
            else:
                log_test("F1: Create public enquiry for testing", False, f"Response: {data}")
        else:
            log_test("F1: Create public enquiry for testing", False, f"Got {resp.status_code}: {resp.text}")
    except Exception as e:
        log_test("F1: Create public enquiry for testing", False, str(e))
    
    if not admin_cookie:
        log_test("F: Enquiries admin tests", False, "No admin cookie available")
        return
    
    cookies = {"pm_admin_session": admin_cookie}
    
    # F2: GET /api/admin/enquiries
    try:
        resp = requests.get(f"{BASE_URL}/admin/enquiries", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "count" in data and "results" in data:
                # Check if our enquiry is in the list
                found = any(e.get("id") == enquiry_id for e in data.get("results", []))
                if found or data["count"] > 0:
                    log_test("F2: GET /admin/enquiries returns enquiries", True)
                else:
                    log_test("F2: GET /admin/enquiries returns enquiries", False, "Enquiry not found")
            else:
                log_test("F2: GET /admin/enquiries returns enquiries", False, f"Missing fields: {data.keys()}")
        else:
            log_test("F2: GET /admin/enquiries returns enquiries", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("F2: GET /admin/enquiries returns enquiries", False, str(e))
    
    # F3: GET /api/admin/enquiries/export
    try:
        resp = requests.get(f"{BASE_URL}/admin/enquiries/export", cookies=cookies, timeout=10)
        if resp.status_code == 200:
            content_type = resp.headers.get("Content-Type", "")
            content_disp = resp.headers.get("Content-Disposition", "")
            if "text/csv" in content_type and "attachment" in content_disp:
                if "id,created_at,name" in resp.text:
                    log_test("F3: GET /admin/enquiries/export returns CSV", True)
                else:
                    log_test("F3: GET /admin/enquiries/export returns CSV", False, "Missing expected CSV headers")
            else:
                log_test("F3: GET /admin/enquiries/export returns CSV", False, f"Wrong headers: {content_type}, {content_disp}")
        else:
            log_test("F3: GET /admin/enquiries/export returns CSV", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("F3: GET /admin/enquiries/export returns CSV", False, str(e))

def test_data_cleanliness():
    """Test Group G: Data Cleanliness"""
    print("\n=== GROUP G: DATA CLEANLINESS ===")
    
    # G1: Check that products don't have business_type field
    try:
        resp = requests.get(f"{BASE_URL}/products/search?limit=10", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data and len(data["results"]) > 0:
                has_business_type = any("business_type" in p for p in data["results"])
                if not has_business_type:
                    log_test("G1: Products do NOT contain 'business_type' field", True)
                else:
                    log_test("G1: Products do NOT contain 'business_type' field", False, "business_type found in products")
            else:
                log_test("G1: Products do NOT contain 'business_type' field", False, "No results to check")
        else:
            log_test("G1: Products do NOT contain 'business_type' field", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("G1: Products do NOT contain 'business_type' field", False, str(e))
    
    # G2: Check that all products have valid firms
    try:
        resp = requests.get(f"{BASE_URL}/products/search?limit=50", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data and len(data["results"]) > 0:
                valid_firms = {"PRAKASH DISTRIBUTORS", "PRAKASH MEDICAL AGENCY", "NEW PRAKASH MEDICAL AGENCY"}
                invalid_firms = [p.get("firm") for p in data["results"] if p.get("firm") not in valid_firms]
                if len(invalid_firms) == 0:
                    log_test("G2: All products have valid firm values", True)
                else:
                    log_test("G2: All products have valid firm values", False, f"Invalid firms: {set(invalid_firms)}")
            else:
                log_test("G2: All products have valid firm values", False, "No results to check")
        else:
            log_test("G2: All products have valid firm values", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("G2: All products have valid firm values", False, str(e))
    
    # G3: Check that all products have required fields (id, sku, slug)
    try:
        resp = requests.get(f"{BASE_URL}/products/search?limit=10", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if "results" in data and len(data["results"]) > 0:
                missing_fields = []
                for p in data["results"]:
                    if not all(k in p for k in ["id", "sku", "slug"]):
                        missing_fields.append(p.get("name", "unknown"))
                if len(missing_fields) == 0:
                    log_test("G3: All products have id, sku, slug fields", True)
                else:
                    log_test("G3: All products have id, sku, slug fields", False, f"Missing fields in: {missing_fields}")
            else:
                log_test("G3: All products have id, sku, slug fields", False, "No results to check")
        else:
            log_test("G3: All products have id, sku, slug fields", False, f"Got {resp.status_code}")
    except Exception as e:
        log_test("G3: All products have id, sku, slug fields", False, str(e))

def main():
    print("=" * 60)
    print("PRAKASH MEDS - Phase 2A Backend Testing")
    print("=" * 60)
    
    # Run all test groups
    admin_cookie = test_admin_auth()
    test_facets_aggregations()
    test_search_filters()
    test_admin_crud(admin_cookie)
    test_bulk_import(admin_cookie)
    test_enquiries_admin(admin_cookie)
    test_data_cleanliness()
    
    # Summary
    print("\n" + "=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)
    print(f"✅ Passed: {tests_passed}")
    print(f"❌ Failed: {tests_failed}")
    print(f"Total: {tests_passed + tests_failed}")
    print(f"Success Rate: {tests_passed / (tests_passed + tests_failed) * 100:.1f}%")
    print("=" * 60)
    
    # Exit with appropriate code
    sys.exit(0 if tests_failed == 0 else 1)

if __name__ == "__main__":
    main()
