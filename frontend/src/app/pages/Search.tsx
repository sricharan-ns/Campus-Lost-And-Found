import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Search as SearchIcon, Filter, MapPin, Calendar, Tag, X } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { categories, locations } from '../data/mockData';
import { apiCall } from '../utils/api';
import { Item } from './Dashboard';

export function Search() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);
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

  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesLocation = selectedLocation === 'all' || item.location === selectedLocation;
    
    // Type and Status logic adapted to backend Item status
    let matchesType = true;
    if (selectedType === 'found') matchesType = item.status === 'Found' || item.status === 'Resolved';
    if (selectedType === 'lost') matchesType = item.status === 'Lost';

    let matchesStatus = true;
    if (selectedStatus === 'verified') matchesStatus = item.status === 'Resolved';
    // If pending/claimed, we don't have direct mapping on the item itself unless we check claims, just show all for now.
    
    return matchesSearch && matchesCategory && matchesLocation && matchesType && matchesStatus;
  });

  const clearFilters = () => {
    setSelectedCategory('all');
    setSelectedLocation('all');
    setSelectedType('all');
    setSelectedStatus('all');
    setSearchQuery('');
  };

  const hasActiveFilters = selectedCategory !== 'all' || 
                          selectedLocation !== 'all' || 
                          selectedType !== 'all' || 
                          selectedStatus !== 'all' ||
                          searchQuery !== '';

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
        title="Search Items" 
        subtitle="Find lost or found items"
      />
      
      <div className="flex-1 overflow-auto">
        <div className="flex h-full">
          {/* Filter Sidebar */}
          <div className="w-80 bg-white border-r border-gray-200 p-6 overflow-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-700" />
                <h2 className="font-semibold text-gray-900">Filters</h2>
              </div>
              {hasActiveFilters && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={clearFilters}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <X className="w-4 h-4 mr-1" />
                  Clear
                </Button>
              )}
            </div>

            <div className="space-y-6">
              {/* Category Filter */}
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map(category => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Location Filter */}
              <div className="space-y-2">
                <Label>Location</Label>
                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Locations</SelectItem>
                    {locations.map(location => (
                      <SelectItem key={location} value={location}>
                        {location}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Type Filter */}
              <div className="space-y-2">
                <Label>Item Type</Label>
                <Select value={selectedType} onValueChange={setSelectedType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="found">Found Items</SelectItem>
                    <SelectItem value="lost">Lost Items</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Status Filter */}
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="claimed">Claimed</SelectItem>
                    <SelectItem value="verified">Verified</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="flex-1 p-8 overflow-auto">
            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative max-w-2xl">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  placeholder="Search by name or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-12"
                />
              </div>
            </div>

            {/* Results Count */}
            <div className="mb-6">
              <p className="text-gray-600">
                Found <span className="font-semibold text-gray-900">{filteredItems.length}</span> items
              </p>
            </div>

            {/* Results Grid */}
            {loading ? (
              <div className="text-center py-12 text-gray-500">Loading items...</div>
            ) : filteredItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredItems.map(item => (
                  <ItemCard key={item._id} item={item} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <SearchIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No items found</h3>
                <p className="text-gray-500">Try adjusting your filters or search query</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
