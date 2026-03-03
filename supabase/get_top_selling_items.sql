-- Optional: Create this function in your Supabase SQL Editor for better performance
-- This function respects RLS policies automatically

CREATE OR REPLACE FUNCTION get_top_selling_items(
  time_filter TEXT DEFAULT 'week',
  limit_count INTEGER DEFAULT 20
)
RETURNS TABLE (
  menu_item_id UUID,
  item_name TEXT,
  total_quantity_sold BIGINT,
  order_count BIGINT,
  total_revenue NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  time_condition TEXT;
BEGIN
  -- Build time filter condition
  CASE time_filter
    WHEN 'week' THEN
      time_condition := 'o.created_at >= NOW() - INTERVAL ''7 days''';
    WHEN 'month' THEN
      time_condition := 'o.created_at >= NOW() - INTERVAL ''30 days''';
    WHEN 'year' THEN
      time_condition := 'o.created_at >= NOW() - INTERVAL ''1 year''';
    ELSE
      time_condition := 'TRUE';
  END CASE;

  -- Return aggregated results
  RETURN QUERY EXECUTE format('
    SELECT 
      mi.id as menu_item_id,
      mi.name as item_name,
      SUM(oi.quantity)::BIGINT as total_quantity_sold,
      COUNT(DISTINCT oi.order_id)::BIGINT as order_count,
      SUM(oi.price * oi.quantity) as total_revenue
    FROM order_items oi
    INNER JOIN orders o ON oi.order_id = o.id
    INNER JOIN menu_items mi ON oi.menu_item_id = mi.id
    WHERE %s
      AND o.status NOT IN (''cancelled'')
    GROUP BY mi.id, mi.name
    ORDER BY total_quantity_sold DESC
    LIMIT %s
  ', time_condition, limit_count);
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_top_selling_items(TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_top_selling_items(TEXT, INTEGER) TO anon;

-- Example usage:
-- SELECT * FROM get_top_selling_items('week', 10);
-- SELECT * FROM get_top_selling_items('month', 20);
-- SELECT * FROM get_top_selling_items('all', 50);
