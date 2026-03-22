# Physical Coupon Printer Setup Guide

## Overview
The system automatically prints a physical coupon when an entry is saved to the database. This provides instant physical proof of lunch entry.

## What Gets Printed
The coupon includes:
- **Entry ID (UID)**: U1001, U1002, etc. (large, bold)
- **Date**: Full date (e.g., 22 Mar 2026)
- **Time**: Entry time (e.g., 12:05 PM)
- **Barcode**: Simple barcode representation of UID
- **Border**: Dashed border for easy tearing

**Coupon Size**: Optimized for 80mm thermal printers (standard receipt size)

## Supported Printers

### 1. Thermal Receipt Printers (Recommended)
**Examples:**
- Epson TM-T20II/TM-T82
- Star TSP143III
- Bixolon SRP-350
- Any 80mm/58mm thermal printer

**Advantages:**
- Fast printing (instant)
- No ink/toner needed
- Cheap per-print cost
- Compact size
- Perfect for receipts/coupons

**Price Range:** $100-$250

### 2. Regular Printers
Works with any standard printer:
- HP DeskJet, LaserJet
- Canon PIXMA
- Epson EcoTank
- Brother laser printers

**Note:** Will print on full A4/Letter paper (wasteful for small coupons)

### 3. Label Printers
- Dymo, Brother P-Touch
- Zebra label printers
- Works but might need size adjustment

## Setup Instructions

### For Windows

#### Step 1: Connect Printer
1. Connect printer via:
   - **USB cable** (most common), or
   - **Network/WiFi** (if printer supports)
   - **Bluetooth** (some models)

#### Step 2: Install Printer Drivers
1. Download drivers from manufacturer website:
   - Epson: https://epson.com/support
   - Star: https://www.starmicronics.com/support
   - Bixolon: https://www.bixolonusa.com/support
   
2. Run installer and follow instructions

3. Verify installation:
   - Go to **Settings → Devices → Printers & Scanners**
   - Your printer should appear in the list

#### Step 3: Configure Printer
1. Open **Printers & Scanners**
2. Click your printer → **Manage**
3. Click **Printing Preferences**
4. Set:
   - **Paper Size**: 80mm (or custom size)
   - **Orientation**: Portrait
   - **Quality**: Normal (fast mode)
   - **Auto-cut**: Enabled (if available)

#### Step 4: Set as Default Printer (Optional)
1. In Printers & Scanners
2. Click your receipt printer
3. Click **"Set as default"**
4. This makes it print automatically without selection

### For Mac

#### Step 1: Connect Printer
1. Connect printer (USB/Network/Bluetooth)

#### Step 2: Add Printer
1. **System Preferences → Printers & Scanners**
2. Click **"+"** button
3. Select your printer from the list
4. Click **Add**

#### Step 3: Configure
1. Select printer in list
2. Click **Options & Supplies**
3. Set paper size to **80mm** or **Roll Paper**

### For Linux/Ubuntu

#### Step 1: Install CUPS
```bash
sudo apt-get install cups
```

#### Step 2: Add Printer
```bash
sudo system-config-printer
```

#### Step 3: Configure via web interface
Open browser: `http://localhost:631`

## Testing the Printer

### Test 1: Print from Browser
1. Open the canteen app: `https://photo-coupon.preview.emergentagent.com/`
2. Create a test entry
3. When "Entry Saved!" appears, print dialog should open automatically
4. Select your printer and click **Print**

### Test 2: Manual Test Print
1. Windows: Right-click printer → **Print Test Page**
2. Mac: Print any document to verify

### Test 3: Browser Print Test
1. Open any webpage
2. Press **Ctrl+P** (Windows) or **Cmd+P** (Mac)
3. Select your receipt printer
4. Print to verify connection

## Troubleshooting

### Issue: Print dialog doesn't appear
**Solution:**
- Check browser pop-up settings
- Allow pop-ups for the canteen app
- Chrome: Settings → Privacy → Pop-ups and redirects → Allow

### Issue: Printer not showing in list
**Solution:**
- Reinstall printer drivers
- Check USB/network connection
- Restart printer and computer
- Check printer is powered on

### Issue: Prints but cut off or wrong size
**Solution:**
- Set paper size to 80mm in printer settings
- Adjust margins to minimal (0mm)
- Enable auto-cut feature

### Issue: Prints blank pages
**Solution:**
- Check thermal paper roll (not installed backwards)
- Paper might be expired (thermal paper has shelf life)
- Clean printer head

### Issue: Slow printing
**Solution:**
- Update printer drivers
- Use USB connection instead of network (faster)
- Enable fast/draft mode in printer settings

## Automatic Printing Behavior

### How It Works
1. User confirms and saves entry
2. Success screen appears
3. **Print dialog automatically opens** after 0.5 seconds
4. Coupon is sent to default printer
5. After printing (or 8 seconds), system resets for next entry

### Browser Settings
**Important:** Allow automatic printing for best experience

**Chrome:**
1. Visit: `chrome://settings/content/popups`
2. Add: `https://photo-coupon.preview.emergentagent.com`
3. Allow pop-ups and printing

**Edge:**
Similar to Chrome settings

**Safari:**
Preferences → Websites → Pop-up Windows → Allow

## Best Practices

### For Kiosk Mode
1. **Set printer as default** - No manual selection needed
2. **Enable auto-cut** - Coupons separate automatically
3. **Keep paper roll loaded** - Check daily
4. **Test print daily** - Ensure printer is working

### Paper Management
- **Thermal paper**: Keep away from heat and sunlight
- **Shelf life**: 2-3 years if stored properly
- **Buy in bulk**: Thermal rolls are cheap (~$0.50/roll)
- **Standard size**: 80mm x 50m rolls

### Maintenance
- **Clean printer head**: Monthly with isopropyl alcohol
- **Check paper sensors**: Ensure they detect paper properly
- **Firmware updates**: Check manufacturer website quarterly

## Cost Analysis

### One-time Costs
| Item | Price |
|------|-------|
| Thermal Printer | $150-250 |
| USB Cable (if not included) | $5-10 |

### Recurring Costs
| Item | Price | Quantity |
|------|-------|----------|
| Thermal Paper Roll (80mm) | $0.50 | ~200 coupons/roll |
| **Per coupon** | **$0.0025** | **Very cheap!** |

**Example:** 100 coupons/day = $0.25/day = $7.50/month

## Recommended Printer Setup

**For High Volume (100+ coupons/day):**
- **Epson TM-T20II** or **Star TSP143III**
- USB connection for speed
- Auto-cutter enabled
- Set as default printer

**For Low Volume (<50 coupons/day):**
- Any thermal or regular printer works
- Network/WiFi connection OK
- Manual printer selection acceptable

## Advanced: Direct Thermal Printing (Optional)

For completely automatic printing without browser dialogs, you'd need:
1. **Receipt printer with network/serial interface**
2. **Print server software** (e.g., Node.js print service)
3. **Direct ESC/POS commands** (thermal printer language)

This requires additional setup but eliminates all user interaction. Contact support if you need this level of automation.

## Support

If printer is not working:
1. Check this guide first
2. Test with any other document/webpage
3. Verify printer shows in system settings
4. Try different browser (Chrome recommended)
5. Check manufacturer support website

**The system is ready to print! Connect your printer and test with a sample entry.**
