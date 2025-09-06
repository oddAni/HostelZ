import { useState, useEffect } from 'react'
import { Mountain, Tent, Music, Plane, Phone, Mail, MapPin, Users, Clock, DollarSign, LogIn, UserPlus, LogOut } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/hooks/use-toast'
import { Toaster } from '@/components/ui/toaster'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { AuthDialog } from '@/components/auth/AuthDialog'
import { PayPalPayment } from '@/components/PayPalPayment'

interface Package {
  id: string
  name: string
  category: string
  description: string
  duration: string
  price: number
  max_participants: number
  included_items: string[]
  image_url: string
  location: string
}

interface BookingForm {
  package_id: string
  customer_name: string
  customer_email: string
  customer_phone: string
  participants: number
  preferred_date: string
  special_requests: string
}

interface InquiryForm {
  name: string
  email: string
  phone: string
  subject: string
  message: string
}

const API_URL = (import.meta as any).env.VITE_API_URL || 'http://localhost:8000'

function AppContent() {
  const [packages, setPackages] = useState<Package[]>([])
  const [filteredPackages, setFilteredPackages] = useState<Package[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [isBookingOpen, setIsBookingOpen] = useState(false)
  const [isInquiryOpen, setIsInquiryOpen] = useState(false)
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [isPaymentOpen, setIsPaymentOpen] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null)
  const [currentBookingId, setCurrentBookingId] = useState<string | null>(null)
  const [bookingForm, setBookingForm] = useState({
    participants: 1,
    preferredDate: '',
    specialRequests: ''
  })
  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  })

  const { user, logout, token } = useAuth()

  useEffect(() => {
    fetchPackages()
  }, [])

  useEffect(() => {
    if (selectedCategory === 'all') {
      setFilteredPackages(packages)
    } else {
      setFilteredPackages(packages.filter(pkg => pkg.category === selectedCategory))
    }
  }, [packages, selectedCategory])

  const fetchPackages = async () => {
    try {
      const response = await fetch(`${API_URL}/packages`)
      const data = await response.json()
      setPackages(data)
    } catch (error) {
      console.error('Error fetching packages:', error)
      toast({
        title: "Error",
        description: "Failed to load packages. Please try again.",
        variant: "destructive"
      })
    }
  }

  const handleBookNow = (pkg: Package) => {
    if (!user) {
      setAuthMode('login')
      setIsAuthOpen(true)
      return
    }
    setSelectedPackage(pkg)
    setIsBookingOpen(true)
  }

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPackage || !user) return

    try {
      const response = await fetch(`${API_URL}/bookings/protected`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          package_id: selectedPackage.id,
          participants: bookingForm.participants,
          preferred_date: bookingForm.preferredDate,
          special_requests: bookingForm.specialRequests,
        }),
      })

      if (response.ok) {
        const booking = await response.json()
        setCurrentBookingId(booking.id)
        setIsBookingOpen(false)
        setIsPaymentOpen(true)
        toast({
          title: "Booking Created!",
          description: "Please complete your payment to confirm the booking.",
        })
      } else {
        throw new Error('Booking failed')
      }
    } catch (error) {
      toast({
        title: "Booking Failed",
        description: "Please try again later.",
        variant: "destructive",
      })
    }
  }

  const handlePaymentSuccess = () => {
    setIsPaymentOpen(false)
    setCurrentBookingId(null)
    setBookingForm({
      participants: 1,
      preferredDate: '',
      specialRequests: ''
    })
    toast({
      title: "Adventure Confirmed!",
      description: "Your booking is confirmed. Get ready for an amazing experience!",
    })
  }

  const handlePaymentCancel = () => {
    setIsPaymentOpen(false)
    setCurrentBookingId(null)
  }

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const response = await fetch(`${API_URL}/inquiries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: inquiryForm.name,
          email: inquiryForm.email,
          phone: inquiryForm.phone,
          subject: inquiryForm.subject,
          message: inquiryForm.message,
        }),
      })

      if (response.ok) {
        toast({
          title: "Inquiry Sent!",
          description: "We'll get back to you soon.",
        })
        setIsInquiryOpen(false)
        setInquiryForm({
          name: '',
          email: '',
          phone: '',
          subject: '',
          message: ''
        })
      } else {
        throw new Error('Inquiry failed')
      }
    } catch (error) {
      toast({
        title: "Inquiry Failed",
        description: "Please try again later.",
        variant: "destructive",
      })
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'camping': return <Tent className="w-5 h-5" />
      case 'trekking': return <Mountain className="w-5 h-5" />
      case 'night_party': return <Music className="w-5 h-5" />
      case 'travel': return <Plane className="w-5 h-5" />
      case 'adventure_sports': return <Mountain className="w-5 h-5" />
      default: return null
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'camping': return 'bg-green-100 text-green-800'
      case 'trekking': return 'bg-blue-100 text-blue-800'
      case 'night_party': return 'bg-purple-100 text-purple-800'
      case 'travel': return 'bg-orange-100 text-orange-800'
      case 'adventure_sports': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="animated-gradient fixed inset-0 opacity-20"></div>
      <div className="relative z-10">
        <motion.header 
          initial={{ y: -100 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass-card border-b border-white/10 sticky top-0 z-50"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <motion.div 
                className="flex items-center space-x-2"
                whileHover={{ scale: 1.05 }}
              >
                <Mountain className="h-8 w-8 text-purple-400" />
                <h1 className="text-xl font-bold neon-text">Uttarakhand Adventures</h1>
              </motion.div>
              <nav className="hidden md:flex space-x-8 items-center">
                <a href="#packages" className="text-gray-300 hover:text-purple-400 transition-colors">Packages</a>
                <a href="#about" className="text-gray-300 hover:text-purple-400 transition-colors">About</a>
                <a href="#contact" className="text-gray-300 hover:text-purple-400 transition-colors">Contact</a>
                {user ? (
                  <div className="flex items-center space-x-4">
                    <span className="text-gray-300">Welcome, {user.full_name}</span>
                    <Button
                      onClick={logout}
                      variant="outline"
                      size="sm"
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </Button>
                  </div>
                ) : (
                  <div className="flex space-x-2">
                    <Button
                      onClick={() => {
                        setAuthMode('login')
                        setIsAuthOpen(true)
                      }}
                      variant="outline"
                      size="sm"
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      <LogIn className="w-4 h-4 mr-2" />
                      Login
                    </Button>
                    <Button
                      onClick={() => {
                        setAuthMode('register')
                        setIsAuthOpen(true)
                      }}
                      size="sm"
                      className="gradient-bg hover:opacity-90"
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Sign Up
                    </Button>
                  </div>
                )}
              </nav>
            </div>
          </div>
        </motion.header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <motion.section 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-12"
          >
            <motion.h2 
              className="text-5xl font-bold mb-4 neon-text"
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              Discover the Magic of Uttarakhand
            </motion.h2>
            <motion.p 
              className="text-xl text-gray-300 max-w-3xl mx-auto"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              From thrilling river rafting in Rishikesh to serene camping in the Himalayas, 
              experience the best adventure sports and natural beauty that Uttarakhand has to offer.
            </motion.p>
          </motion.section>

          <motion.section 
            id="packages" 
            className="mb-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          >
            <div className="flex flex-col md:flex-row justify-between items-center mb-8">
              <h3 className="text-3xl font-bold text-white mb-4 md:mb-0">Adventure Packages</h3>
              <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full md:w-auto">
                <TabsList className="grid w-full grid-cols-3 md:grid-cols-6 bg-white/10 border-white/20">
                  <TabsTrigger value="all" className="data-[state=active]:bg-purple-500">All</TabsTrigger>
                  <TabsTrigger value="adventure_sports" className="data-[state=active]:bg-purple-500">Sports</TabsTrigger>
                  <TabsTrigger value="trekking" className="data-[state=active]:bg-purple-500">Trekking</TabsTrigger>
                  <TabsTrigger value="camping" className="data-[state=active]:bg-purple-500">Camping</TabsTrigger>
                  <TabsTrigger value="night_party" className="data-[state=active]:bg-purple-500">Parties</TabsTrigger>
                  <TabsTrigger value="travel" className="data-[state=active]:bg-purple-500">Travel</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <motion.div 
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, staggerChildren: 0.1 }}
            >
              <AnimatePresence>
                {filteredPackages.map((pkg, index) => (
                  <motion.div
                    key={pkg.id}
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -50 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    whileHover={{ y: -10 }}
                  >
                    <Card className="glass-card border-white/20 overflow-hidden hover-lift">
                      <div className="relative h-48">
                        <img
                          src={pkg.image_url}
                          alt={pkg.name}
                          className="w-full h-full object-cover"
                        />
                        <Badge className="absolute top-2 right-2 gradient-bg">
                          {getCategoryIcon(pkg.category)}
                        </Badge>
                      </div>
                      <CardHeader>
                        <CardTitle className="text-xl text-white">{pkg.name}</CardTitle>
                        <CardDescription className="text-gray-300">{pkg.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="flex items-center text-sm text-gray-400">
                            <MapPin className="w-4 h-4 mr-1" />
                            {pkg.location}
                          </div>
                          <div className="flex items-center text-sm text-gray-400">
                            <Clock className="w-4 h-4 mr-1" />
                            {pkg.duration}
                          </div>
                          <div className="flex items-center text-sm text-gray-400">
                            <Users className="w-4 h-4 mr-1" />
                            Max {pkg.max_participants} participants
                          </div>
                          <div className="flex items-center text-lg font-bold neon-text">
                            <DollarSign className="w-5 h-5 mr-1" />
                            ₹{pkg.price.toLocaleString()}
                          </div>
                        </div>
                        <div className="mt-4">
                          <p className="text-sm text-gray-400 mb-2">Included:</p>
                          <div className="flex flex-wrap gap-1">
                            {pkg.included_items.slice(0, 3).map((item, index) => (
                              <Badge key={index} variant="secondary" className="text-xs bg-white/10 text-white">
                                {item}
                              </Badge>
                            ))}
                            {pkg.included_items.length > 3 && (
                              <Badge variant="secondary" className="text-xs bg-white/10 text-white">
                                +{pkg.included_items.length - 3} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter className="flex gap-2">
                        <Button 
                          className="flex-1 gradient-bg hover:opacity-90"
                          onClick={() => handleBookNow(pkg)}
                        >
                          Book Now
                        </Button>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
                              Details
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="glass-card border-white/20">
                            <DialogHeader>
                              <DialogTitle className="text-white">{pkg.name}</DialogTitle>
                              <DialogDescription className="text-gray-300">{pkg.description}</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <img
                                src={pkg.image_url}
                                alt={pkg.name}
                                className="w-full h-64 object-cover rounded-lg"
                              />
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <h4 className="font-semibold text-white">Duration</h4>
                                  <p className="text-gray-300">{pkg.duration}</p>
                                </div>
                                <div>
                                  <h4 className="font-semibold text-white">Price</h4>
                                  <p className="neon-text font-bold">₹{pkg.price.toLocaleString()}</p>
                                </div>
                                <div>
                                  <h4 className="font-semibold text-white">Location</h4>
                                  <p className="text-gray-300">{pkg.location}</p>
                                </div>
                                <div>
                                  <h4 className="font-semibold text-white">Max Participants</h4>
                                  <p className="text-gray-300">{pkg.max_participants}</p>
                                </div>
                              </div>
                              <div>
                                <h4 className="font-semibold mb-2 text-white">What's Included</h4>
                                <ul className="list-disc list-inside space-y-1 text-gray-300">
                                  {pkg.included_items.map((item, index) => (
                                    <li key={index}>{item}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </CardFooter>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </motion.section>

          <motion.section 
            className="text-center"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.8 }}
          >
            <Dialog open={isInquiryOpen} onOpenChange={setIsInquiryOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="gradient-bg hover:opacity-90 neon-glow">
                  Have Questions? Contact Us
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-card border-white/20">
                <DialogHeader>
                  <DialogTitle className="text-white">Send us an Inquiry</DialogTitle>
                  <DialogDescription className="text-gray-300">
                    Have questions about our packages? We'd love to help you plan your adventure!
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleInquirySubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="inquiry-name" className="text-white">Name</Label>
                      <Input
                        id="inquiry-name"
                        value={inquiryForm.name}
                        onChange={(e) => setInquiryForm(prev => ({ ...prev, name: e.target.value }))}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="inquiry-email" className="text-white">Email</Label>
                      <Input
                        id="inquiry-email"
                        type="email"
                        value={inquiryForm.email}
                        onChange={(e) => setInquiryForm(prev => ({ ...prev, email: e.target.value }))}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="inquiry-phone" className="text-white">Phone</Label>
                      <Input
                        id="inquiry-phone"
                        value={inquiryForm.phone}
                        onChange={(e) => setInquiryForm(prev => ({ ...prev, phone: e.target.value }))}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="inquiry-subject" className="text-white">Subject</Label>
                      <Input
                        id="inquiry-subject"
                        value={inquiryForm.subject}
                        onChange={(e) => setInquiryForm(prev => ({ ...prev, subject: e.target.value }))}
                        className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="inquiry-message" className="text-white">Message</Label>
                    <Textarea
                      id="inquiry-message"
                      value={inquiryForm.message}
                      onChange={(e) => setInquiryForm(prev => ({ ...prev, message: e.target.value }))}
                      rows={4}
                      className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full gradient-bg hover:opacity-90">
                    Send Inquiry
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </motion.section>
        </main>

        <Dialog open={isBookingOpen} onOpenChange={setIsBookingOpen}>
          <DialogContent className="glass-card border-white/20">
            <DialogHeader>
              <DialogTitle className="text-white">Book Your Adventure</DialogTitle>
              <DialogDescription className="text-gray-300">
                {selectedPackage && `Book ${selectedPackage.name} - ₹${selectedPackage.price.toLocaleString()}`}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleBookingSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="participants" className="text-white">Participants</Label>
                  <Select
                    value={bookingForm.participants.toString()}
                    onValueChange={(value) => setBookingForm(prev => ({ ...prev, participants: parseInt(value) }))}
                  >
                    <SelectTrigger className="bg-white/5 border-white/20 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-900 border-white/20">
                      {Array.from({ length: selectedPackage?.max_participants || 10 }, (_, i) => (
                        <SelectItem key={i + 1} value={(i + 1).toString()} className="text-white hover:bg-white/10">
                          {i + 1} {i === 0 ? 'Person' : 'People'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="preferred-date" className="text-white">Preferred Date</Label>
                  <Input
                    id="preferred-date"
                    type="date"
                    value={bookingForm.preferredDate}
                    onChange={(e) => setBookingForm(prev => ({ ...prev, preferredDate: e.target.value }))}
                    min={new Date().toISOString().split('T')[0]}
                    className="bg-white/5 border-white/20 text-white"
                    required
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="special-requests" className="text-white">Special Requests (Optional)</Label>
                <Textarea
                  id="special-requests"
                  value={bookingForm.specialRequests}
                  onChange={(e) => setBookingForm(prev => ({ ...prev, specialRequests: e.target.value }))}
                  rows={3}
                  placeholder="Any special requirements or requests..."
                  className="bg-white/5 border-white/20 text-white placeholder:text-gray-400"
                />
              </div>
              <Button type="submit" className="w-full gradient-bg hover:opacity-90">
                Proceed to Payment
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
          <DialogContent className="sm:max-w-md bg-transparent border-none p-0">
            {selectedPackage && currentBookingId && (
              <PayPalPayment
                bookingId={currentBookingId}
                amount={selectedPackage.price * bookingForm.participants}
                packageName={selectedPackage.name}
                onPaymentSuccess={handlePaymentSuccess}
                onCancel={handlePaymentCancel}
              />
            )}
          </DialogContent>
        </Dialog>

        <AuthDialog
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          initialMode={authMode}
        />
      </div>
      </main>

      <footer className="bg-gray-900 text-white py-12 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Mountain className="w-6 h-6" />
                <h3 className="text-lg font-bold">Uttarakhand Adventures</h3>
              </div>
              <p className="text-gray-400">
                Your gateway to Uttarakhand's most thrilling adventures. From Ganga river rafting 
                to Himalayan treks, we make your dream adventures a reality.
              </p>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">Contact Info</h4>
              <div className="space-y-2 text-gray-400">
                <div className="flex items-center space-x-2">
                  <Phone className="w-4 h-4" />
                  <span>+91 98765 43210</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Mail className="w-4 h-4" />
                  <span>info@uttarakhandadventures.com</span>
                </div>
              </div>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">Adventures</h4>
              <div className="space-y-2 text-gray-400">
                <div>River Rafting</div>
                <div>Bungee Jumping</div>
                <div>Himalayan Trekking</div>
                <div>Adventure Sports</div>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 Uttarakhand Adventures. All rights reserved.</p>
          </div>
        </div>
      </footer>

      <Toaster />
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
