import { Grid } from '@mui/material';
import { 
  Inventory, 
  ShoppingCart, 
  AttachMoney 
} from '@mui/icons-material';
import PropTypes from 'prop-types';
import StatsCard from './StatsCard';
import { formatCurrency, formatNumber } from '../../utils/formatters';

const StatsCards = ({ stats, loading }) => {

  const statsConfig = [
    {
      title: 'Total Products',
      value: loading ? '...' : formatNumber(stats.totalProducts),
      trend: stats.productsTrend,
      icon: <Inventory sx={{ fontSize: 28 }} />,
      color: 'info'
    },
    {
      title: 'Total Orders',
      value: loading ? '...' : formatNumber(stats.totalOrders),
      trend: stats.ordersTrend,
      icon: <ShoppingCart sx={{ fontSize: 28 }} />,
      color: 'warning'
    },
    {
      title: 'Total Revenue',
      value: loading ? '...' : formatCurrency(stats.totalRevenue),
      trend: stats.revenueTrend,
      icon: <AttachMoney sx={{ fontSize: 28 }} />,
      color: 'success'
    }
  ];

  return (
    <Grid container spacing={3}>
      {statsConfig.map((stat, index) => (
        <Grid item xs={12} sm={6} md={4} lg={2.4} key={index}>
          <StatsCard
            title={stat.title}
            value={stat.value}
            trend={stat.trend}
            icon={stat.icon}
            color={stat.color}
          />
        </Grid>
      ))}
    </Grid>
  );
};

StatsCards.propTypes = {
  stats: PropTypes.shape({
    totalProducts: PropTypes.number,
    totalOrders: PropTypes.number,
    totalRevenue: PropTypes.number,
    productsTrend: PropTypes.shape({
      value: PropTypes.number,
      direction: PropTypes.oneOf(['up', 'down'])
    }),
    ordersTrend: PropTypes.shape({
      value: PropTypes.number,
      direction: PropTypes.oneOf(['up', 'down'])
    }),
    revenueTrend: PropTypes.shape({
      value: PropTypes.number,
      direction: PropTypes.oneOf(['up', 'down'])
    })
  }).isRequired,
  loading: PropTypes.bool
};

StatsCards.defaultProps = {
  loading: false
};

export default StatsCards;
