#!/usr/bin/env python3
"""
Backend API Testing for PRAKASH MEDS Phase 1
Tests all backend endpoints with realistic Indian pharma data
"""

import requests
import json
import sys
from typing import Dict, Any

# Base URL from environment
BASE_URL = "https://pharma-discovery-2.preview.emergentagent.com/api"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'

def print_test(name: str, passed: bool, details: str = ""):
    status = f"{Colors.GREEN}✅ PASS{Colors.END}" if passed else f"{Colors.RED}❌ FAIL{Colors.END}"
    print(f"\n{status} - {name}")
    if details:
        print(f"  {details}")

def print_section(title: str):
    print(f"\n{Colors.BLUE}{'='*60}{Colors.END}")
    print(f"{Colors.BLUE}{title}{Colors.END}")
    print(f"{Colors.BLUE}{'='*60}{Colors.END}")

# Store test results
test_results = {
    "passed": 0,
    "failed": 0,
    "tests": []
}

def record_result(test_name: str, passed: bool, details: str = ""):
    test_results["tests"].append({
        "name": test_name,
        "passed": passed,
        "details": details
    })
    if passed:
        test_results["passed"] += 1
    else:
        test_results["failed"] += 1

# Global variable to store a product ID for enquiry testing
sample_product_id = None

def test_stats():
    """Test GET /api/stats endpoint"""
    print_section("TEST 1: GET /api/stats")
    
    try:
        response = requests.get(f"{BASE_URL}/stats", timeout=10)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code != 200:
            print_test("GET /api/stats - Status Code", False, f"Expected 200, got {response.status_code}")
            record_result("GET /api/stats - Status Code", False, f"Expected 200, got {response.status_code}")
            return False
        
        data = response.json()
        print(f"Response: {json.dumps(data, indent=2)}")
        
        # Check required fields
        required_fields = ['total_products', 'total_companies', 'total_salts', 'available_products']
        all_present = all(field in data for field in required_fields)
        
        if not all_present:
            missing = [f for f in required_fields if f not in data]
            print_test("GET /api/stats - Required Fields", False, f"Missing fields: {missing}")
            record_result("GET /api/stats - Required Fields", False, f"Missing fields: {missing}")
            return False
        
        print_test("GET /api/stats - Required Fields", True, "All required fields present")
        record_result("GET /api/stats - Required Fields", True)
        
        # Check non-zero values
        checks = [
            (data['total_products'] > 0, f"total_products > 0 (got {data['total_products']})"),
            (data['total_companies'] > 0, f"total_companies > 0 (got {data['total_companies']})"),
            (data['total_salts'] > 0, f"total_salts > 0 (got {data['total_salts']})"),
            (data['available_products'] > 0, f"available_products > 0 (got {data['available_products']})")
        ]
        
        for check, desc in checks:
            print_test(f"GET /api/stats - {desc}", check)
            record_result(f"GET /api/stats - {desc}", check)
        
        return all(check for check, _ in checks)
        
    except Exception as e:
        print_test("GET /api/stats", False, f"Exception: {str(e)}")
        record_result("GET /api/stats", False, f"Exception: {str(e)}")
        return False

def test_search_paracetamol():
    """Test GET /api/products/search?q=paracetamol"""
    print_section("TEST 2: GET /api/products/search?q=paracetamol")
    
    global sample_product_id
    
    try:
        response = requests.get(f"{BASE_URL}/products/search?q=paracetamol&limit=10", timeout=10)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code != 200:
            print_test("Search paracetamol - Status Code", False, f"Expected 200, got {response.status_code}")
            record_result("Search paracetamol - Status Code", False, f"Expected 200, got {response.status_code}")
            return False
        
        data = response.json()
        print(f"Response: count={data.get('count')}, total_matching={data.get('total_matching')}")
        
        if 'results' not in data:
            print_test("Search paracetamol - Results Field", False, "Missing 'results' field")
            record_result("Search paracetamol - Results Field", False, "Missing 'results' field")
            return False
        
        results = data['results']
        print(f"Found {len(results)} products")
        
        if len(results) > 0:
            print(f"Sample result: {results[0].get('name')} - {results[0].get('company')} - {results[0].get('salt')}")
            # Store a product ID for later enquiry test
            sample_product_id = results[0].get('id')
        
        # Check if results contain paracetamol
        has_paracetamol = any(
            'paracetamol' in (p.get('name', '') + ' ' + p.get('salt', '')).lower()
            for p in results
        )
        
        print_test("Search paracetamol - Results Found", len(results) > 0, f"Found {len(results)} products")
        record_result("Search paracetamol - Results Found", len(results) > 0, f"Found {len(results)} products")
        
        print_test("Search paracetamol - Contains Paracetamol", has_paracetamol, "Results contain paracetamol products")
        record_result("Search paracetamol - Contains Paracetamol", has_paracetamol)
        
        return len(results) > 0 and has_paracetamol
        
    except Exception as e:
        print_test("Search paracetamol", False, f"Exception: {str(e)}")
        record_result("Search paracetamol", False, f"Exception: {str(e)}")
        return False

def test_search_typo():
    """Test GET /api/products/search?q=paracitamol (typo test)"""
    print_section("TEST 3: GET /api/products/search?q=paracitamol (FUZZY TYPO)")
    
    try:
        response = requests.get(f"{BASE_URL}/products/search?q=paracitamol", timeout=10)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code != 200:
            print_test("Search typo - Status Code", False, f"Expected 200, got {response.status_code}")
            record_result("Search typo - Status Code", False, f"Expected 200, got {response.status_code}")
            return False
        
        data = response.json()
        results = data.get('results', [])
        print(f"Found {len(results)} products with typo 'paracitamol'")
        
        if len(results) > 0:
            print(f"Sample result: {results[0].get('name')} - {results[0].get('salt')}")
        
        # Check if results contain paracetamol (despite typo)
        has_paracetamol = any(
            'paracetamol' in (p.get('name', '') + ' ' + p.get('salt', '')).lower()
            for p in results
        )
        
        print_test("Search typo - Fuzzy Match Works", len(results) > 0 and has_paracetamol, 
                   f"Typo 'paracitamol' returned {len(results)} paracetamol products")
        record_result("Search typo - Fuzzy Match Works", len(results) > 0 and has_paracetamol, 
                     f"Found {len(results)} products")
        
        return len(results) > 0 and has_paracetamol
        
    except Exception as e:
        print_test("Search typo", False, f"Exception: {str(e)}")
        record_result("Search typo", False, f"Exception: {str(e)}")
        return False

def test_search_company():
    """Test GET /api/products/search?q=abbott"""
    print_section("TEST 4: GET /api/products/search?q=abbott")
    
    try:
        response = requests.get(f"{BASE_URL}/products/search?q=abbott", timeout=10)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code != 200:
            print_test("Search company - Status Code", False, f"Expected 200, got {response.status_code}")
            record_result("Search company - Status Code", False, f"Expected 200, got {response.status_code}")
            return False
        
        data = response.json()
        results = data.get('results', [])
        print(f"Found {len(results)} Abbott products")
        
        if len(results) > 0:
            for i, p in enumerate(results[:3]):
                print(f"  {i+1}. {p.get('name')} - {p.get('company')}")
        
        # Check if results are from Abbott
        all_abbott = all(
            'abbott' in p.get('company', '').lower()
            for p in results
        )
        
        print_test("Search company - Results Found", len(results) > 0, f"Found {len(results)} products")
        record_result("Search company - Results Found", len(results) > 0, f"Found {len(results)} products")
        
        print_test("Search company - All Abbott", all_abbott, "All results are Abbott products")
        record_result("Search company - All Abbott", all_abbott)
        
        return len(results) > 0 and all_abbott
        
    except Exception as e:
        print_test("Search company", False, f"Exception: {str(e)}")
        record_result("Search company", False, f"Exception: {str(e)}")
        return False

def test_search_empty():
    """Test GET /api/products/search (empty q - catalog)"""
    print_section("TEST 5: GET /api/products/search (empty q - catalog)")
    
    try:
        response = requests.get(f"{BASE_URL}/products/search", timeout=10)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code != 200:
            print_test("Search empty - Status Code", False, f"Expected 200, got {response.status_code}")
            record_result("Search empty - Status Code", False, f"Expected 200, got {response.status_code}")
            return False
        
        data = response.json()
        results = data.get('results', [])
        print(f"Found {len(results)} products in catalog")
        
        if len(results) > 0:
            print(f"Sample products:")
            for i, p in enumerate(results[:5]):
                print(f"  {i+1}. {p.get('name')} - {p.get('company')}")
        
        # Should return catalog (up to 30 products)
        catalog_returned = len(results) > 0 and len(results) <= 30
        
        print_test("Search empty - Catalog Returned", catalog_returned, 
                   f"Returned {len(results)} products (expected up to 30)")
        record_result("Search empty - Catalog Returned", catalog_returned, f"Returned {len(results)} products")
        
        return catalog_returned
        
    except Exception as e:
        print_test("Search empty", False, f"Exception: {str(e)}")
        record_result("Search empty", False, f"Exception: {str(e)}")
        return False

def test_enquiry_valid():
    """Test POST /api/enquiries with valid payload"""
    print_section("TEST 6: POST /api/enquiries (valid payload)")
    
    global sample_product_id
    
    # Use a realistic product from seed data
    payload = {
        "name": "Ravi Sharma",
        "store_name": "Sharma Medical Store",
        "mobile": "9876543210",
        "city": "Indore",
        "gst": "27AABCU9603R1ZM",
        "remarks": "Urgent requirement for hospital",
        "items": [
            {
                "id": sample_product_id or "test-id-1",
                "name": "Dolo 650",
                "company": "Micro Labs",
                "salt": "Paracetamol",
                "pack": "15 Tablets",
                "dosage_form": "Tablet",
                "qty": 2
            },
            {
                "id": "test-id-2",
                "name": "Azee 500",
                "company": "Cipla",
                "salt": "Azithromycin",
                "pack": "5 Tablets",
                "dosage_form": "Tablet",
                "qty": 1
            }
        ]
    }
    
    try:
        print(f"Sending enquiry for: {payload['name']} from {payload['store_name']}, {payload['city']}")
        print(f"Items: {len(payload['items'])} products")
        
        response = requests.post(f"{BASE_URL}/enquiries", json=payload, timeout=10)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code != 200:
            print(f"Response: {response.text}")
            print_test("POST enquiry valid - Status Code", False, f"Expected 200, got {response.status_code}")
            record_result("POST enquiry valid - Status Code", False, f"Expected 200, got {response.status_code}")
            return False, None
        
        data = response.json()
        print(f"Response: {json.dumps(data, indent=2)}")
        
        # Check response structure
        has_ok = data.get('ok') == True
        has_id = 'id' in data and data['id']
        has_message = 'message' in data
        
        print_test("POST enquiry valid - Response OK", has_ok, f"ok={data.get('ok')}")
        record_result("POST enquiry valid - Response OK", has_ok)
        
        print_test("POST enquiry valid - Has ID", has_id, f"id={data.get('id')}")
        record_result("POST enquiry valid - Has ID", has_id)
        
        print_test("POST enquiry valid - Has Message", has_message, f"message={data.get('message')}")
        record_result("POST enquiry valid - Has Message", has_message)
        
        return (has_ok and has_id and has_message), data.get('id')
        
    except Exception as e:
        print_test("POST enquiry valid", False, f"Exception: {str(e)}")
        record_result("POST enquiry valid", False, f"Exception: {str(e)}")
        return False, None

def test_enquiry_missing_name():
    """Test POST /api/enquiries missing name (should fail)"""
    print_section("TEST 7: POST /api/enquiries (missing name - expect 400)")
    
    payload = {
        "store_name": "Test Store",
        "mobile": "9876543210",
        "city": "Mumbai",
        "items": [
            {
                "id": "test-id",
                "name": "Test Product",
                "company": "Test Company",
                "salt": "Test Salt",
                "pack": "10 Tablets",
                "dosage_form": "Tablet",
                "qty": 1
            }
        ]
    }
    
    try:
        response = requests.post(f"{BASE_URL}/enquiries", json=payload, timeout=10)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        is_400 = response.status_code == 400
        
        print_test("POST enquiry missing name - Returns 400", is_400, 
                   f"Expected 400, got {response.status_code}")
        record_result("POST enquiry missing name - Returns 400", is_400)
        
        return is_400
        
    except Exception as e:
        print_test("POST enquiry missing name", False, f"Exception: {str(e)}")
        record_result("POST enquiry missing name", False, f"Exception: {str(e)}")
        return False

def test_enquiry_empty_items():
    """Test POST /api/enquiries with empty items (should fail)"""
    print_section("TEST 8: POST /api/enquiries (empty items - expect 400)")
    
    payload = {
        "name": "Test User",
        "store_name": "Test Store",
        "mobile": "9876543210",
        "city": "Delhi",
        "items": []
    }
    
    try:
        response = requests.post(f"{BASE_URL}/enquiries", json=payload, timeout=10)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        is_400 = response.status_code == 400
        
        print_test("POST enquiry empty items - Returns 400", is_400, 
                   f"Expected 400, got {response.status_code}")
        record_result("POST enquiry empty items - Returns 400", is_400)
        
        return is_400
        
    except Exception as e:
        print_test("POST enquiry empty items", False, f"Exception: {str(e)}")
        record_result("POST enquiry empty items", False, f"Exception: {str(e)}")
        return False

def test_get_enquiries(expected_id=None):
    """Test GET /api/enquiries"""
    print_section("TEST 9: GET /api/enquiries")
    
    try:
        response = requests.get(f"{BASE_URL}/enquiries", timeout=10)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code != 200:
            print_test("GET enquiries - Status Code", False, f"Expected 200, got {response.status_code}")
            record_result("GET enquiries - Status Code", False, f"Expected 200, got {response.status_code}")
            return False
        
        data = response.json()
        results = data.get('results', [])
        print(f"Found {len(results)} enquiries")
        
        if len(results) > 0:
            print(f"Latest enquiry: {results[0].get('name')} from {results[0].get('store_name')}, {results[0].get('city')}")
            print(f"  Items: {len(results[0].get('items', []))} products")
        
        has_results = len(results) > 0
        print_test("GET enquiries - Has Results", has_results, f"Found {len(results)} enquiries")
        record_result("GET enquiries - Has Results", has_results, f"Found {len(results)} enquiries")
        
        # Check if our created enquiry is present
        if expected_id:
            found_our_enquiry = any(e.get('id') == expected_id for e in results)
            print_test("GET enquiries - Contains Created Enquiry", found_our_enquiry, 
                       f"Found enquiry with id={expected_id}")
            record_result("GET enquiries - Contains Created Enquiry", found_our_enquiry)
            return has_results and found_our_enquiry
        
        return has_results
        
    except Exception as e:
        print_test("GET enquiries", False, f"Exception: {str(e)}")
        record_result("GET enquiries", False, f"Exception: {str(e)}")
        return False

def print_summary():
    """Print test summary"""
    print_section("TEST SUMMARY")
    
    total = test_results["passed"] + test_results["failed"]
    pass_rate = (test_results["passed"] / total * 100) if total > 0 else 0
    
    print(f"\nTotal Tests: {total}")
    print(f"{Colors.GREEN}Passed: {test_results['passed']}{Colors.END}")
    print(f"{Colors.RED}Failed: {test_results['failed']}{Colors.END}")
    print(f"Pass Rate: {pass_rate:.1f}%")
    
    if test_results["failed"] > 0:
        print(f"\n{Colors.RED}Failed Tests:{Colors.END}")
        for test in test_results["tests"]:
            if not test["passed"]:
                print(f"  ❌ {test['name']}")
                if test["details"]:
                    print(f"     {test['details']}")
    
    return test_results["failed"] == 0

def main():
    print(f"\n{Colors.BLUE}{'='*60}{Colors.END}")
    print(f"{Colors.BLUE}PRAKASH MEDS - Phase 1 Backend API Testing{Colors.END}")
    print(f"{Colors.BLUE}Base URL: {BASE_URL}{Colors.END}")
    print(f"{Colors.BLUE}{'='*60}{Colors.END}")
    
    # Run all tests in sequence
    test_stats()
    test_search_paracetamol()
    test_search_typo()
    test_search_company()
    test_search_empty()
    
    # Enquiry tests
    success, enquiry_id = test_enquiry_valid()
    test_enquiry_missing_name()
    test_enquiry_empty_items()
    test_get_enquiries(enquiry_id if success else None)
    
    # Print summary
    all_passed = print_summary()
    
    # Exit with appropriate code
    sys.exit(0 if all_passed else 1)

if __name__ == "__main__":
    main()
