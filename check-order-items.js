const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://vneyymatkiagdvoejquc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZuZXl5bWF0a2lhZ2R2b2VqcXVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDYwMTkxNDIsImV4cCI6MjA2MTU5NTE0Mn0.c52Wrh1v1rW_D_5HSZpgBTL9xZCIx3kw4M01cpw0e7M';

async function checkOrderItems() {
  console.log('\n=== CHECKING ORDER_ITEMS TABLE ===\n');
  
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  
  // First check if table exists and is accessible
  const { data: items1, error: error1, count } = await supabase
    .from('order_items')
    .select('*', { count: 'exact' })
    .limit(10);
  
  console.log('Direct query result:');
  console.log('  Error:', error1?.message || 'None');
  console.log('  Count:', count);
  console.log('  Items returned:', items1?.length || 0);
  
  if (items1 && items1.length > 0) {
    console.log('\n  Sample items:');
    items1.slice(0, 3).forEach((item, idx) => {
      console.log(`    ${idx + 1}.`, JSON.stringify(item, null, 2));
    });
  }
  console.log('');
  
  // Try with a specific order_id
  const { data: orders } = await supabase
    .from('orders')
    .select('id')
    .limit(1);
  
  if (orders && orders.length > 0) {
    const orderId = orders[0].id;
    console.log('Testing with specific order_id:', orderId);
    
    const { data: specificItems, error: error2 } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId);
    
    console.log('  Result:', specificItems?.length || 0, 'items');
    console.log('  Error:', error2?.message || 'None');
  }
  console.log('');
  
  // Check without any RLS (this will fail if RLS is strict)
  const { data: allItemsNoFilter, error: error3 } = await supabase
    .from('order_items')
    .select('id, order_id, menu_item_id, quantity, price');
  
  console.log('Query without filters:');
  console.log('  Error:', error3?.message || 'None');
  console.log('  Items:', allItemsNoFilter?.length || 0);
  
  if (allItemsNoFilter && allItemsNoFilter.length > 0) {
    console.log('  First 3:');
    allItemsNoFilter.slice(0, 3).forEach((item, idx) => {
      console.log(`    ${idx + 1}. Order: ${item.order_id}, MenuItem: ${item.menu_item_id}, Qty: ${item.quantity}, Price: ${item.price}`);
    });
  }
  
  console.log('\n=== CHECK COMPLETE ===\n');
  
  if (!allItemsNoFilter || allItemsNoFilter.length === 0) {
    console.log('CONCLUSION: The order_items table appears to be EMPTY or RLS is blocking all access.');
    console.log('This means:');
    console.log('  1. Orders might have been created without order items');
    console.log('  2. OR there\'s a strict RLS policy preventing reads');
    console.log('  3. Top selling items report will be empty');
  } else {
    console.log('CONCLUSION: order_items table has data and is accessible!');
  }
}

checkOrderItems().catch(console.error);
