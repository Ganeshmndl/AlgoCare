import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import Box from '@mui/material/Box';

export default function BreadcrumbsBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const pathnames = location.pathname.split('/').filter((x) => x);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center' }}>
      {location.pathname !== '/' && (
        <IconButton color="primary" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowBackIcon />
        </IconButton>
      )}
      <Breadcrumbs aria-label="breadcrumb" sx={{ ml: 1 }}>
        <Link component={RouterLink} underline="hover" color="inherit" to="/">
          Home
        </Link>
        {pathnames.map((value, index) => {
          const to = `/${pathnames.slice(0, index + 1).join('/')}`;
          const last = index === pathnames.length - 1;
          return last ? (
            <Typography color="text.primary" key={to}>
              {decodeURIComponent(value)}
            </Typography>
          ) : (
            <Link underline="hover" color="inherit" component={RouterLink} to={to} key={to}>
              {decodeURIComponent(value)}
            </Link>
          );
        })}
      </Breadcrumbs>
    </Box>
  );
}

