import React, { useState } from 'react'
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from '@/hooks/use-toast'
import { motion } from 'framer-motion'

interface PayPalPaymentProps {
  bookingId: string
  amount: number
  packageName: string
  onPaymentSuccess: () => void
  onCancel: () => void
}

export const PayPalPayment: React.FC<PayPalPaymentProps> = ({
  bookingId,
  amount,
  packageName,
  onPaymentSuccess,
  onCancel
}) => {
  const [isProcessing, setIsProcessing] = useState(false)
  const { token } = useAuth()
  const API_URL = (import.meta as any).env.VITE_API_URL || 'http://localhost:8000'

  const initialOptions = {
    clientId: "test",
    currency: "USD",
    intent: "capture",
  }

  const processPayment = async (paymentId: string) => {
    try {
      const response = await fetch(`${API_URL}/payments/process`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          booking_id: bookingId,
          payment_method: 'paypal',
          payment_id: paymentId,
          amount: amount
        }),
      })

      if (response.ok) {
        toast({
          title: "Payment Successful!",
          description: "Your booking has been confirmed.",
        })
        onPaymentSuccess()
      } else {
        throw new Error('Payment processing failed')
      }
    } catch (error) {
      toast({
        title: "Payment Error",
        description: "There was an issue processing your payment. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="glass-card border-white/20">
        <CardHeader>
          <CardTitle className="text-xl font-bold text-white text-center">
            Complete Your Payment
          </CardTitle>
          <div className="text-center space-y-2">
            <p className="text-gray-300">{packageName}</p>
            <p className="text-2xl font-bold neon-text">₹{amount.toLocaleString()}</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <PayPalScriptProvider options={initialOptions}>
            <PayPalButtons
              style={{
                layout: "vertical",
                color: "blue",
                shape: "rect",
                label: "paypal"
              }}
              createOrder={(_, actions) => {
                return actions.order.create({
                  intent: "CAPTURE",
                  purchase_units: [
                    {
                      amount: {
                        currency_code: "USD",
                        value: (amount / 80).toFixed(2),
                      },
                      description: packageName,
                    },
                  ],
                })
              }}
              onApprove={async (_, actions) => {
                setIsProcessing(true)
                try {
                  const details = await actions.order?.capture()
                  if (details?.id) {
                    await processPayment(details.id)
                  }
                } catch (error) {
                  toast({
                    title: "Payment Error",
                    description: "There was an issue with your payment. Please try again.",
                    variant: "destructive",
                  })
                } finally {
                  setIsProcessing(false)
                }
              }}
              onError={(err) => {
                console.error('PayPal error:', err)
                toast({
                  title: "Payment Error",
                  description: "PayPal encountered an error. Please try again.",
                  variant: "destructive",
                })
              }}
            />
          </PayPalScriptProvider>
          
          <div className="text-center">
            <Button
              variant="outline"
              onClick={onCancel}
              className="border-white/20 text-white hover:bg-white/10"
              disabled={isProcessing}
            >
              Cancel Payment
            </Button>
          </div>
          
          {isProcessing && (
            <div className="text-center text-gray-400">
              Processing your payment...
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}
