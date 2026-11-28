import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const EmailConfirmed = () => {
  const navigate = useNavigate();

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handleEmailConfirmation = async () => {
      try {
        // Get the session to check if user is authenticated
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Session error:', error);
          setStatus('error');
          setMessage('There was an error confirming your email. Please try again.');
          return;
        }

        if (session?.user) {
          // User is authenticated and email is confirmed
          setStatus('success');
          setMessage('Your college email has been successfully verified!');

          toast({
            title: "Welcome to BU_Basket",
            description: "Your account is now verified and ready to use.",
          });

          // Redirect to home page after 3 seconds
          setTimeout(() => {
            navigate('/', { replace: true });
          }, 3000);
        } else {
          setStatus('error');
          setMessage('Email confirmation failed. Please try clicking the link again or request a new confirmation email.');
        }
      } catch (error) {
        console.error('Confirmation error:', error);
        setStatus('error');
        setMessage('An unexpected error occurred. Please try again.');
      }
    };

    handleEmailConfirmation();
  }, [navigate]);

  const handleContinue = () => {
    navigate('/', { replace: true });
  };

  const handleBackToLogin = () => {
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>Email Confirmed — BU_Basket</title>
        <meta name="description" content="Your college email has been confirmed for BU_Basket." />
      </Helmet>
      
      <Navbar />
      
      <main className="container mx-auto px-4 py-16 max-w-md">
        <Card className="text-center">
          <CardHeader>
            <div className="mx-auto mb-4">
              {status === 'loading' && (
                <Loader2 className="h-16 w-16 text-brand animate-spin" />
              )}
              {status === 'success' && (
                <CheckCircle className="h-16 w-16 text-success" />
              )}
              {status === 'error' && (
                <AlertCircle className="h-16 w-16 text-destructive" />
              )}
            </div>
            <CardTitle className="text-2xl">
              {status === 'loading' && 'Confirming your email...'}
              {status === 'success' && 'Email confirmed'}
              {status === 'error' && 'Confirmation Failed'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              {status === 'loading' && 'Please wait while we verify your college email address.'}
              {message}
            </p>
            
            {status === 'success' && (
              <div className="space-y-4">
                <div className="bg-success/10 border border-success/30 rounded-lg p-4">
                  <p className="text-sm">
                    Your @bennett.edu.in email has been verified!<br/>
                    You now have full access to BU_Basket.
                  </p>
                </div>
                <Button onClick={handleContinue} variant="hero" size="lg" className="w-full">
                  Continue to BU_Basket
                </Button>
                <p className="text-sm text-muted-foreground">
                  Redirecting automatically in a few seconds...
                </p>
              </div>
            )}
            
            {status === 'error' && (
              <div className="space-y-4">
                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
                  <p className="text-sm">
                    If you continue to have issues, please try:
                  </p>
                  <ul className="text-sm mt-2 list-disc list-inside">
                    <li>Requesting a new confirmation email</li>
                    <li>Checking that you're using your @bennett.edu.in email</li>
                    <li>Clearing your browser cache and cookies</li>
                  </ul>
                </div>
                <Button onClick={handleBackToLogin} variant="outline" className="w-full">
                  Back to Login
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      
      <Footer />
    </div>
  );
};

export default EmailConfirmed;