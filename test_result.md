#====================================================================================================
# START - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================

# THIS SECTION CONTAINS CRITICAL TESTING INSTRUCTIONS FOR BOTH AGENTS
# BOTH MAIN_AGENT AND TESTING_AGENT MUST PRESERVE THIS ENTIRE BLOCK

# Communication Protocol:
# If the `testing_agent` is available, main agent should delegate all testing tasks to it.
#
# You have access to a file called `test_result.md`. This file contains the complete testing state
# and history, and is the primary means of communication between main and the testing agent.
#
# Main and testing agents must follow this exact format to maintain testing data. 
# The testing data must be entered in yaml format Below is the data structure:
# 
## user_problem_statement: {problem_statement}
## backend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.py"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## frontend:
##   - task: "Task name"
##     implemented: true
##     working: true  # or false or "NA"
##     file: "file_path.js"
##     stuck_count: 0
##     priority: "high"  # or "medium" or "low"
##     needs_retesting: false
##     status_history:
##         -working: true  # or false or "NA"
##         -agent: "main"  # or "testing" or "user"
##         -comment: "Detailed comment about status"
##
## metadata:
##   created_by: "main_agent"
##   version: "1.0"
##   test_sequence: 0
##   run_ui: false
##
## test_plan:
##   current_focus:
##     - "Task name 1"
##     - "Task name 2"
##   stuck_tasks:
##     - "Task name with persistent issues"
##   test_all: false
##   test_priority: "high_first"  # or "sequential" or "stuck_first"
##
## agent_communication:
##     -agent: "main"  # or "testing" or "user"
##     -message: "Communication message between agents"

# Protocol Guidelines for Main agent
#
# 1. Update Test Result File Before Testing:
#    - Main agent must always update the `test_result.md` file before calling the testing agent
#    - Add implementation details to the status_history
#    - Set `needs_retesting` to true for tasks that need testing
#    - Update the `test_plan` section to guide testing priorities
#    - Add a message to `agent_communication` explaining what you've done
#
# 2. Incorporate User Feedback:
#    - When a user provides feedback that something is or isn't working, add this information to the relevant task's status_history
#    - Update the working status based on user feedback
#    - If a user reports an issue with a task that was marked as working, increment the stuck_count
#    - Whenever user reports issue in the app, if we have testing agent and task_result.md file so find the appropriate task for that and append in status_history of that task to contain the user concern and problem as well 
#
# 3. Track Stuck Tasks:
#    - Monitor which tasks have high stuck_count values or where you are fixing same issue again and again, analyze that when you read task_result.md
#    - For persistent issues, use websearch tool to find solutions
#    - Pay special attention to tasks in the stuck_tasks list
#    - When you fix an issue with a stuck task, don't reset the stuck_count until the testing agent confirms it's working
#
# 4. Provide Context to Testing Agent:
#    - When calling the testing agent, provide clear instructions about:
#      - Which tasks need testing (reference the test_plan)
#      - Any authentication details or configuration needed
#      - Specific test scenarios to focus on
#      - Any known issues or edge cases to verify
#
# 5. Call the testing agent with specific instructions referring to test_result.md
#
# IMPORTANT: Main agent must ALWAYS update test_result.md BEFORE calling the testing agent, as it relies on this file to understand what to test next.

#====================================================================================================
# END - Testing Protocol - DO NOT EDIT OR REMOVE THIS SECTION
#====================================================================================================



#====================================================================================================
# Testing Data - Main Agent and testing sub agent both should log testing data below this section
#====================================================================================================

user_problem_statement: |
  Build PRAKASH MEDS - a B2B pharma product discovery platform (NOT a consumer pharmacy).
  Phase 1 focus (aha moment):
  1) Premium homepage with hero, google-style search bar, trust indicators
  2) Instant fuzzy product search (by brand / salt / company) with typo tolerance
  3) Product cards showing availability (no prices, ever), company, salt, pack, dosage form, business type, firm
  4) Enquiry cart + submission (name/store/mobile/city/gst/remarks) saved to MongoDB

backend:
  - task: "Auto-seed sample catalogue on first API hit"
    implemented: true
    working: true
    file: "app/api/[[...path]]/route.js, lib/seedData.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Seeds ~61 realistic products on first call across 19 companies + 3 firms. Idempotent via count check."
      - working: true
        agent: "testing"
        comment: "✅ VERIFIED: Auto-seeding working perfectly. GET /api/stats confirms 61 products, 19 companies, 56 salts seeded successfully. All subsequent API calls work with seeded data."

  - task: "GET /api/stats"
    implemented: true
    working: true
    file: "app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Returns total_products, total_companies, total_salts, available_products."
      - working: true
        agent: "testing"
        comment: "✅ VERIFIED: Returns correct JSON with total_products=61, total_companies=19, total_salts=56, available_products=53. All fields present and non-zero."

  - task: "GET /api/products/search with fuzzy typo tolerance"
    implemented: true
    working: true
    file: "app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Supports q param, empty q returns catalog. JS-side Levenshtein tolerance. Manual curl showed 'paracitamol' -> 5 paracetamol matches."
      - working: true
        agent: "testing"
        comment: "✅ VERIFIED: All search scenarios working. q=paracetamol returns 5 products. FUZZY TYPO TEST: q=paracitamol (typo) correctly returns 5 paracetamol products via Levenshtein. q=abbott returns 5 Abbott products. Empty q returns 30-item catalog. Perfect!"

  - task: "POST /api/enquiries and GET /api/enquiries"
    implemented: true
    working: true
    file: "app/api/[[...path]]/route.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Validates name/store_name/mobile/city + at least 1 item. Persists enquiry with items snapshot."
      - working: true
        agent: "testing"
        comment: "✅ VERIFIED: POST /api/enquiries with valid payload returns {ok:true, id:<uuid>, message}. Validation working: missing name returns 400, empty items returns 400. GET /api/enquiries returns created enquiry with all fields. Perfect!"

frontend:
  - task: "Homepage hero + search + cart + enquiry flow"
    implemented: true
    working: "NA"
    file: "app/page.js"
    stuck_count: 0
    priority: "high"
    needs_retesting: false
    status_history:
      - working: "NA"
        agent: "main"
        comment: "Awaiting user validation before running frontend testing agent."

metadata:
  created_by: "main_agent"
  version: "1.0"
  test_sequence: 2
  run_ui: false

test_plan:
  current_focus: []
  stuck_tasks: []
  test_all: false
  test_priority: "high_first"

agent_communication:
  - agent: "main"
    message: |
      Phase 1 built. Please test backend endpoints only:
      1) GET /api/stats -> non-zero counts
      2) GET /api/products/search?q=paracetamol -> returns matches
      3) GET /api/products/search?q=paracitamol -> fuzzy: still returns paracetamol matches
      4) GET /api/products/search?q=abbott -> returns Abbott products
      5) GET /api/products/search (no q) -> returns catalog
      6) POST /api/enquiries with valid payload (name, store_name, mobile, city, items[]) -> 200 ok
      7) POST /api/enquiries missing name/mobile/city/store or empty items -> 400 error
      8) GET /api/enquiries -> returns the created enquiry
      DB: MongoDB via MONGO_URL, DB_NAME defaults to prakash_meds. Do NOT test the frontend.
  
  - agent: "testing"
    message: |
      ✅ BACKEND TESTING COMPLETE - ALL TESTS PASSED (18/18 - 100%)
      
      Tested all Phase 1 backend endpoints with comprehensive scenarios:
      
      1. ✅ GET /api/stats - Returns correct counts (61 products, 19 companies, 56 salts, 53 available)
      2. ✅ GET /api/products/search?q=paracetamol - Returns 5 matching products
      3. ✅ GET /api/products/search?q=paracitamol (FUZZY TYPO) - Levenshtein working! Returns 5 paracetamol products despite typo
      4. ✅ GET /api/products/search?q=abbott - Returns 5 Abbott company products
      5. ✅ GET /api/products/search (empty q) - Returns 30-item catalog
      6. ✅ POST /api/enquiries (valid) - Creates enquiry, returns {ok:true, id:<uuid>, message}
      7. ✅ POST /api/enquiries (missing name) - Correctly returns 400 error
      8. ✅ POST /api/enquiries (empty items) - Correctly returns 400 error
      9. ✅ GET /api/enquiries - Returns created enquiry with all fields
      
      Auto-seeding verified working. All validation rules working. All HTTP status codes correct.
      MongoDB persistence confirmed. Fuzzy search with typo tolerance is excellent!
      
      NO CRITICAL ISSUES FOUND. Backend is production-ready for Phase 1.
