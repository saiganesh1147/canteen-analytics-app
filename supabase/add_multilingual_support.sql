-- Migration: Add multilingual support for menu items
-- Date: 2026-03-03
-- Purpose: Add name_te and name_hi columns to menu_items table and populate with translations

-- Step 1: Add new columns for Telugu and Hindi names
ALTER TABLE menu_items 
ADD COLUMN IF NOT EXISTS name_te TEXT,
ADD COLUMN IF NOT EXISTS name_hi TEXT;

-- Step 2: Rename existing 'name' column to 'name_en' (if not already done)
-- Note: If your existing column is already called 'name', we'll work with it as name_en

-- Step 3: Populate translated names (you should replace these with actual translations)
-- For now, we'll copy the English name and add language-specific translations

UPDATE menu_items SET name_te = 
  CASE name
    WHEN 'Chicken Biryani' THEN 'చికెన్ బిర్యానీ'
    WHEN 'Paneer Tikka' THEN 'పన్నీర్ టిక్కా'
    WHEN 'Masala Dosa' THEN 'మసాలా దోశ'
    WHEN 'Butter Chicken' THEN 'బటర్ చికెన్'
    WHEN 'Veg Pulao' THEN 'వెజ్ పులావ్'
    WHEN 'Dal Tadka' THEN 'దాల్ తడ్క'
    WHEN 'Naan' THEN 'నాన్'
    WHEN 'Roti' THEN 'రోటి'
    WHEN 'Samosa' THEN 'సమోసా'
    WHEN 'Gulab Jamun' THEN 'గులాబ్ జామన్'
    ELSE name -- Keep English as fallback
  END
WHERE name_te IS NULL;

UPDATE menu_items SET name_hi = 
  CASE name
    WHEN 'Chicken Biryani' THEN 'चिकन बिरयानी'
    WHEN 'Paneer Tikka' THEN 'पनीर टिक्का'
    WHEN 'Masala Dosa' THEN 'मसाला डोसा'
    WHEN 'Butter Chicken' THEN 'बटर चिकन'
    WHEN 'Veg Pulao' THEN 'वेज पुलाव'
    WHEN 'Dal Tadka' THEN 'दाल तड़का'
    WHEN 'Naan' THEN 'नान'
    WHEN 'Roti' THEN 'रोटी'
    WHEN 'Samosa' THEN 'समोसा'
    WHEN 'Gulab Jamun' THEN 'गुलाब जामुन'
    ELSE name -- Keep English as fallback
  END
WHERE name_hi IS NULL;

-- Step 4: For any items without translations, copy English name
UPDATE menu_items SET name_te = name WHERE name_te IS NULL OR name_te = '';
UPDATE menu_items SET name_hi = name WHERE name_hi IS NULL OR name_hi = '';

-- Verification query (uncomment to check results)
-- SELECT id, name, name_te, name_hi FROM menu_items LIMIT 10;
