import requests
import sys
import io
from datetime import datetime
from PIL import Image

class CanteenRegistryTester:
    def __init__(self, base_url="https://photo-coupon.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.created_entries = []

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {}
        
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=data)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, headers=headers)
                else:
                    headers['Content-Type'] = 'application/json'
                    response = requests.post(url, json=data, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {response_data}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def create_test_image(self):
        """Create a test image for upload"""
        # Create a simple test image
        img = Image.new('RGB', (640, 480), color='red')
        img_bytes = io.BytesIO()
        img.save(img_bytes, format='JPEG')
        img_bytes.seek(0)
        return img_bytes

    def test_daily_count_initial(self):
        """Test getting daily count (should work even with no entries)"""
        success, response = self.run_test(
            "Get Daily Count (Initial)",
            "GET",
            "entries/daily-count",
            200
        )
        return success

    def test_create_entry(self):
        """Test creating a new entry with photo"""
        img_bytes = self.create_test_image()
        files = {'file': ('test.jpg', img_bytes, 'image/jpeg')}
        
        success, response = self.run_test(
            "Create Entry",
            "POST",
            "entries",
            200,
            files=files
        )
        
        if success and response:
            # Verify response structure
            required_fields = ['id', 'uid', 'date', 'time', 'photo_url']
            for field in required_fields:
                if field not in response:
                    print(f"❌ Missing field in response: {field}")
                    return False
            
            # Verify UID format (should be U1001, U1002, etc.)
            uid = response.get('uid', '')
            if not uid.startswith('U') or not uid[1:].isdigit():
                print(f"❌ Invalid UID format: {uid}")
                return False
            
            self.created_entries.append(response)
            print(f"   Created entry with UID: {uid}")
            return True
        
        return False

    def test_get_entries(self):
        """Test getting all entries"""
        success, response = self.run_test(
            "Get All Entries",
            "GET",
            "entries",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} entries")
            return True
        return False

    def test_get_entries_by_date(self):
        """Test getting entries filtered by date"""
        today = datetime.now().strftime("%Y-%m-%d")
        success, response = self.run_test(
            "Get Entries by Date",
            "GET",
            "entries",
            200,
            data={"date": today}
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} entries for {today}")
            return True
        return False

    def test_daily_count_after_entry(self):
        """Test getting daily count after creating entries"""
        success, response = self.run_test(
            "Get Daily Count (After Entry)",
            "GET",
            "entries/daily-count",
            200
        )
        
        if success and 'count' in response:
            count = response['count']
            print(f"   Today's count: {count}")
            return count > 0
        return False

    def test_monthly_summary(self):
        """Test getting monthly summary"""
        success, response = self.run_test(
            "Get Monthly Summary",
            "GET",
            "entries/monthly-summary",
            200
        )
        
        if success and response:
            required_fields = ['month', 'daily_counts', 'total']
            for field in required_fields:
                if field not in response:
                    print(f"❌ Missing field in monthly summary: {field}")
                    return False
            
            print(f"   Month: {response['month']}, Total: {response['total']}")
            return True
        return False

    def test_photo_download(self):
        """Test downloading a photo from storage"""
        if not self.created_entries:
            print("❌ No entries created, skipping photo download test")
            return False
        
        entry = self.created_entries[0]
        photo_url = entry.get('photo_url', '')
        
        if not photo_url:
            print("❌ No photo URL in entry")
            return False
        
        # Extract the file path from the photo URL
        if '/api/files/' in photo_url:
            file_path = photo_url.split('/api/files/')[-1]
            success, response = self.run_test(
                "Download Photo",
                "GET",
                f"files/{file_path}",
                200
            )
            return success
        else:
            print(f"❌ Invalid photo URL format: {photo_url}")
            return False

def main():
    print("🚀 Starting Canteen Registry Backend Tests")
    print("=" * 50)
    
    tester = CanteenRegistryTester()
    
    # Test sequence
    tests = [
        tester.test_daily_count_initial,
        tester.test_create_entry,
        tester.test_create_entry,  # Create second entry to test UID increment
        tester.test_get_entries,
        tester.test_get_entries_by_date,
        tester.test_daily_count_after_entry,
        tester.test_monthly_summary,
        tester.test_photo_download,
    ]
    
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Tests completed: {tester.tests_passed}/{tester.tests_run}")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())