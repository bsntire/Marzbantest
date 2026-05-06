import {
  Box,
  Button,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  VStack,
  Text,
  Code,
  Alert,
  AlertIcon,
  PinInput,
  PinInputField,
  HStack,
  useToast,
  Container,
  IconButton,
  chakra,
} from "@chakra-ui/react";
import { ShieldCheckIcon } from "@heroicons/react/24/outline";
import { QRCodeSVG } from "qrcode.react";
import { useState, useEffect } from "react";
import { fetch } from "service/http";

const TwoFactorIcon = chakra(ShieldCheckIcon, {
  baseStyle: {
    w: 4,
    h: 4,
  },
});

export const TwoFASettings = () => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [step, setStep] = useState<"setup" | "verify" | "disable">("setup");
  const [secret, setSecret] = useState("");
  const [uri, setUri] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const toast = useToast();

  useEffect(() => {
    if (isOpen) {
      check2FAStatus();
    }
  }, [isOpen]);

  const check2FAStatus = async () => {
    setCheckingStatus(true);
    try {
      const response = await fetch("/admin");
      setIs2FAEnabled(response.twofa_enabled || false);
    } catch (err) {
      console.error("Failed to check 2FA status", err);
    } finally {
      setCheckingStatus(false);
    }
  };

  const setup2FA = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/admin/2fa/setup", { method: "post" });
      setSecret(response.secret);
      setUri(response.uri);
      setStep("verify");
    } catch (err: any) {
      setError(err.response?._data?.detail || "Failed to setup 2FA");
    } finally {
      setLoading(false);
    }
  };

  const enable2FA = async () => {
    setLoading(true);
    setError("");
    try {
      await fetch("/admin/2fa/enable", {
        method: "post",
        body: JSON.stringify({ code }),
        headers: { "Content-Type": "application/json" },
      });
      toast({
        title: "2FA Enabled",
        description: "Two-factor authentication has been enabled",
        status: "success",
        duration: 5000,
        isClosable: true,
      });
      setIs2FAEnabled(true);
      onClose();
      setStep("setup");
      setCode("");
      setSecret("");
      setUri("");
    } catch (err: any) {
      setError(err.response?._data?.detail || "Invalid code");
    } finally {
      setLoading(false);
    }
  };

  const disable2FA = async () => {
    setLoading(true);
    setError("");
    try {
      await fetch("/admin/2fa/disable", {
        method: "post",
        body: JSON.stringify({ code }),
        headers: { "Content-Type": "application/json" },
      });
      toast({
        title: "2FA Disabled",
        description: "Two-factor authentication has been disabled",
        status: "info",
        duration: 5000,
        isClosable: true,
      });
      setIs2FAEnabled(false);
      onClose();
      setStep("setup");
      setCode("");
    } catch (err: any) {
      setError(err.response?._data?.detail || "Invalid code");
    } finally {
      setLoading(false);
    }
  };

  const resetAndClose = () => {
    onClose();
    setTimeout(() => {
      setStep("setup");
      setCode("");
      setError("");
      setSecret("");
      setUri("");
    }, 300);
  };

  return (
    <>
      <IconButton
        size="sm"
        variant="outline"
        aria-label="2FA settings"
        icon={<TwoFactorIcon />}
        onClick={onOpen}
      />

      <Modal isOpen={isOpen} onClose={resetAndClose} size="md" isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            Two-Factor Authentication
            {is2FAEnabled && (
              <Text fontSize="sm" color="green.500" mt={1}>
                ✓ Enabled
              </Text>
            )}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {checkingStatus ? (
              <VStack spacing={4} py={8}>
                <Text>Loading...</Text>
              </VStack>
            ) : (
              <>
                {step === "setup" && (
                  <VStack spacing={4}>
                    <Text>
                      Enhance your account security by enabling two-factor authentication.
                    </Text>
                    {!is2FAEnabled ? (
                      <Button
                        colorScheme="blue"
                        onClick={setup2FA}
                        isLoading={loading}
                        width="full"
                      >
                        Setup 2FA
                      </Button>
                    ) : (
                      <Button
                        colorScheme="red"
                        variant="outline"
                        onClick={() => {
                          setStep("disable");
                          setCode("");
                          setError("");
                        }}
                        width="full"
                      >
                        Disable 2FA
                      </Button>
                    )}
                  </VStack>
                )}

                {step === "verify" && (
                  <VStack spacing={4}>
                    <Alert status="info">
                      <AlertIcon />
                      Scan this QR code with Google Authenticator or similar app
                    </Alert>
                    <Container centerContent>
                      <Box p={4} bg="white" borderRadius="lg" display="inline-block">
                        {uri && <QRCodeSVG value={uri} size={200} />}
                      </Box>
                    </Container>
                    <Text fontSize="sm">
                      Or manually enter this code: <Code>{secret}</Code>
                    </Text>
                    <Text>Enter the 6-digit code from your authenticator app:</Text>
                    <HStack justify="center">
                      <PinInput otp onChange={setCode} size="lg">
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                      </PinInput>
                    </HStack>
                    {error && (
                      <Alert status="error">
                        <AlertIcon />
                        {error}
                      </Alert>
                    )}
                    <Button
                      colorScheme="green"
                      onClick={enable2FA}
                      isLoading={loading}
                      width="full"
                    >
                      Enable 2FA
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setStep("setup");
                        setCode("");
                        setError("");
                      }}
                      width="full"
                    >
                      Back
                    </Button>
                  </VStack>
                )}

                {step === "disable" && (
                  <VStack spacing={4}>
                    <Alert status="warning">
                      <AlertIcon />
                      Enter your 6-digit code to disable 2FA
                    </Alert>
                    <HStack justify="center">
                      <PinInput otp onChange={setCode} size="lg">
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                        <PinInputField />
                      </PinInput>
                    </HStack>
                    {error && (
                      <Alert status="error">
                        <AlertIcon />
                        {error}
                      </Alert>
                    )}
                    <Button
                      colorScheme="red"
                      onClick={disable2FA}
                      isLoading={loading}
                      width="full"
                    >
                      Disable 2FA
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setStep("setup");
                        setCode("");
                        setError("");
                      }}
                      width="full"
                    >
                      Cancel
                    </Button>
                  </VStack>
                )}
              </>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" onClick={resetAndClose}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};