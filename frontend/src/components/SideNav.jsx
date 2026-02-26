import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';

export default function SideNav({ title, items }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle1" gutterBottom>{title}</Typography>
        <Stack spacing={1}>
          {items.map((it)=>(
            <Button key={it.label} variant="outlined" onClick={it.onClick}>{it.label}</Button>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}

