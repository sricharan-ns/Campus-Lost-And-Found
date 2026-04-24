import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { MapPin, Calendar, Tag } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Card, CardContent } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { apiCall } from '../utils/api';

export interface Item {
  _id: string;
  name: string;
  category: string;
  description: string;
  location: string;
  date: string;
  image?: string;
  status: string;
  _restricted?: boolean;
}

export function Dashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Found');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const data = await apiCall('/items');
        setItems(data);
      } catch (error) {
        console.error('Failed to fetch items');
      } finally {
        setLoading(false);
      }
    };
    fetchItems();
  }, []);

  // Backend already excludes Resolved — only show active Found and Lost items
  const foundItems = items.filter(item => item.status === 'Found');
  const lostItems = items.filter(item => item.status === 'Lost');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Resolved':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'Found':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Lost':
      default:
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    }
  };

  const ItemCard = ({ item }: { item: Item }) => (
    <Card
      className="overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer group"
      onClick={() => navigate(`/item/${item._id}`)}
    >
      <div className="aspect-video overflow-hidden bg-gray-100 relative">
        {item._restricted ? (
          // Privacy placeholder for Found items
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200 gap-2">
            <span className="text-4xl">🔒</span>
            <span className="text-xs font-medium text-gray-500">Image restricted</span>
          </div>
        ) : item.image ? (
          <img
            src={item.image}
            alt={item.name}
            className="w-full h-full object-contain bg-gray-100 group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">No Image</div>
        )}
        {item._restricted && (
          <span className="absolute top-2 right-2 bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">Admin Only</span>
        )}
      </div>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-gray-900 text-base group-hover:text-blue-600 transition-colors">{item.name}</h3>
          <Badge className={getStatusColor(item.status)}>
            {item.status}
          </Badge>
        </div>

        <div className="space-y-1.5 mb-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Tag className="w-3.5 h-3.5" />
            <span>{item.category}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <MapPin className="w-3.5 h-3.5" />
            <span>{item.location}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar className="w-3.5 h-3.5" />
            <span>{new Date(item.date).toLocaleDateString()}</span>
          </div>
        </div>

        {item._restricted ? (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2 italic">
            🔒 Full details visible to admin only. Visit the admin office with proof of ownership.
          </p>
        ) : (
          <p className="text-sm text-gray-600 line-clamp-2">
            {item.description}
          </p>
        )}

        <div className="mt-3 text-xs text-blue-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
          Click to view details →
        </div>
      </CardContent>
    </Card>
  );

  return (
    <>
      <Header 
        title="Home" 
        subtitle="View and manage lost and found items"
      />
      
      <div className="flex-1 overflow-auto p-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="Found">Found Items ({foundItems.length})</TabsTrigger>
            <TabsTrigger value="Lost">Lost Items ({lostItems.length})</TabsTrigger>
          </TabsList>

          {loading ? (
            <div className="mt-12 text-center text-gray-500">Loading items...</div>
          ) : (
            <>
              <TabsContent value="Found" className="mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {foundItems.map(item => (
                    <ItemCard key={item._id} item={item} />
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="Lost" className="mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {lostItems.map(item => (
                    <ItemCard key={item._id} item={item} />
                  ))}
                </div>
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>
    </>
  );
}