const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://vneyymatkiagdvoejquc.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZuZXl5bWF0a2lhZ2R2b2VqcXVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDYwMTkxNDIsImV4cCI6MjA2MTU5NTE0Mn0.c52Wrh1v1rW_D_5HSZpgBTL9xZCIx3kw4M01cpw0e7M';

async function checkOrderStatuses() {
  console.log('\n=== ANALYZING ORDER STATUSES ===\n');
  
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  
  // Get all orders
  const { data: orders, error } = await supabase
    .from('orders')
    .select('status, payment_status, total_amount, created_at')
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Error:', error.message);
    return;
  }
  
  console.log('Total orders in database:', orders?.length || 0);
  console.log('');
  
  // Group by payment_status
  const paymentStatusGroups = {};
  const statusGroups = {};
  let totalRevenue = 0;
  
  orders?.forEach(order => {
    // Count payment statuses
    const paymentStatus = order.payment_status || 'null';
    paymentStatusGroups[paymentStatus] = (paymentStatusGroups[paymentStatus] || 0) + 1;
    
    // Count order statuses
    const status = order.status || 'null';
    statusGroups[status] = (statusGroups[status] || 0) + 1;
    
    totalRevenue += Number(order.total_amount) || 0;
  });
  
  console.log('PAYMENT STATUS BREAKDOWN:');
  Object.entries(paymentStatusGroups).forEach(([status, count]) => {
    console.log(`  ${status}: ${count} orders`);
  });
  console.log('');
  
  console.log('ORDER STATUS BREAKDOWN:');
  Object.entries(statusGroups).forEach(([status, count]) => {
    console.log(`  ${status}: ${count} orders`);
  });
  console.log('');
  
  console.log('TOTAL REVENUE (all orders): ₹' + totalRevenue.toFixed(2));
  console.log('');
  
  // Show recent orders
  console.log('RECENT ORDERS (last 5):');
  orders?.slice(0, 5).forEach((order, idx) => {
    console.log(`  ${idx + 1}. Amount: ₹${order.total_amount} | Status: ${order.status} | Payment: ${order.payment_status} | Date: ${order.created_at}`);
  });
  console.log('');
  
  console.log('=== ANALYSIS COMPLETE ===\n');
  console.log('ISSUE IDENTIFIED:');
  console.log('Your dashboard filters for payment_status = "completed"');
  console.log(`But you have ${paymentStatusGroups['completed'] || 0} orders with that status`);
  console.log(`You have ${paymentStatusGroups['pending'] || 0} orders with payment_status = "pending"`);
  console.log('');
  console.log('SOLUTION: Update the dashboard to show pending orders OR mark some orders as completed');
}

checkOrderStatuses().catch(console.error);
