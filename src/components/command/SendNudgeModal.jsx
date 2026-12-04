import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { runAiTask } from "@/lib/aiTask";
import { toast } from "sonner";

export default function SendNudgeModal({ open, onClose, onSuccess, users, senderName }) {
  const [formData, setFormData] = useState({
    subject: "",
    message: "",
    tone: "encouraging"
  });
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);

  const userArray = Array.isArray(users) ? users : [users];
  const isBulk = userArray.length > 1;

  const handleGenerateAI = async () => {
    setGenerating(true);
    try {
      const userNames = userArray.map(u => u.full_name || u.email).join(", ");
      
      const response = await runAiTask('nudge_message', {
        recipients: userNames,
        tone: formData.tone,
        sender: senderName,
      }, {
        type: "object",
        properties: {
          subject: { type: "string" },
          message: { type: "string" }
        }
      });

      if (response?.subject && response?.message) {
        setFormData(prev => ({
          ...prev,
          subject: response.subject,
          message: response.message
        }));
        toast.success("Message generated with AI!");
      }
    } catch (error) {
      console.error('AI generation error:', error);
      toast.error("Failed to generate message with AI");
    } finally {
      setGenerating(false);
    }
  };

  const handleSend = async () => {
    if (!formData.subject.trim() || !formData.message.trim()) {
      toast.error("Please enter both subject and message");
      return;
    }

    setSending(true);
    try {
      const emailPromises = userArray.map(user =>
        base44.functions.invoke('sendAppEmail', {
          task: 'manager_nudge',
          input: {
            to: user.email,
            subject: formData.subject,
            message: formData.message,
            recipientName: user.full_name
          }
        })
      );

      await Promise.all(emailPromises);

      // Create notification records
      const notificationPromises = userArray.map(user =>
        base44.functions.invoke('createNotification', {
          user_email: user.email,
          type: 'nudge',
          title: formData.subject,
          message: formData.message,
          priority: 'medium',
          scheduled_for: new Date().toISOString()
        })
      );

      await Promise.all(notificationPromises);

      toast.success(`Nudge sent to ${userArray.length} user(s)`);
      if (onSuccess) onSuccess();
      handleClose();
    } catch (error) {
      console.error('Error sending nudge:', error);
      toast.error('Failed to send nudge');
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    setFormData({
      subject: "",
      message: "",
      tone: "encouraging"
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="w-5 h-5 text-orange-600" />
            Send {isBulk ? 'Bulk' : ''} Nudge / Reminder
          </DialogTitle>
          <p className="text-sm text-gray-600 mt-2">
            Sending to: {userArray.map(u => u.full_name || u.email).join(", ")}
          </p>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Message Tone</Label>
            <Select
              value={formData.tone}
              onValueChange={(value) => setFormData(prev => ({ ...prev, tone: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="encouraging">Encouraging & Supportive</SelectItem>
                <SelectItem value="motivational">Motivational & Energizing</SelectItem>
                <SelectItem value="professional">Professional & Direct</SelectItem>
                <SelectItem value="caring">Caring & Empathetic</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleGenerateAI}
            disabled={generating}
            className="w-full"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating with AI...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Message with AI
              </>
            )}
          </Button>

          <div className="space-y-2">
            <Label htmlFor="subject">Subject Line</Label>
            <Input
              id="subject"
              value={formData.subject}
              onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
              placeholder="e.g., Keep Up the Great Work on Your Leadership Journey!"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea
              id="message"
              value={formData.message}
              onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
              placeholder="Write your encouraging message here..."
              rows={8}
              className="resize-none"
            />
            <p className="text-xs text-gray-500">
              {formData.message.length} characters
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={sending}>
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={sending || !formData.subject.trim() || !formData.message.trim()}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {sending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Send to {userArray.length} User{userArray.length !== 1 ? 's' : ''}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}